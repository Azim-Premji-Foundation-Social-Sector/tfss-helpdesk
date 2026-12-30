from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from frappe.tests.utils import change_settings

from helpdesk.helpdesk.doctype.hd_ticket.api import new
from helpdesk.helpdesk.doctype.hd_ticket.hd_ticket import MAX_COPY_ADDRESSES, HDTicket
from helpdesk.test_utils import make_agent, make_contact, unique_email

SENDER = frappe._dict(name="Support", email_id="support@example.com")


class TestNewTicketCopy(IntegrationTestCase):
    def setUp(self):
        frappe.set_user("Administrator")
        self.customer = make_contact("copy_customer")["user"]
        self.raised_by = frappe.db.get_value("User", self.customer, "email")

    def tearDown(self):
        frappe.set_user("Administrator")

    def raise_ticket(self, cc=None, bcc=None) -> str:
        frappe.set_user(self.customer)
        try:
            ticket = new(
                {"subject": "Copy test", "description": "<p>Printer is down</p>"},
                [],
                None,
                cc,
                bcc,
            )
        finally:
            frappe.set_user("Administrator")
        self.addCleanup(frappe.delete_doc, "HD Ticket", ticket["name"], force=True)
        return ticket["name"]

    def first_message(self, ticket: str):
        return frappe.get_last_doc(
            "Communication",
            filters={"reference_doctype": "HD Ticket", "reference_name": ticket},
        )

    def raise_copied_ticket(self, cc, bcc=None, agents=()):
        """Raise a ticket as if the assignment rule picked `agents`; return the mails."""
        assigned = [frappe._dict(name=agent) for agent in agents]
        # every agent may open every ticket, so a CC'd agent counts as having access
        unrestricted = {"restrict_tickets_by_agent_group": 0}
        with change_settings("HD Settings", unrestricted), patch.object(
            HDTicket, "sender_email", return_value=SENDER
        ), patch.object(HDTicket, "get_assigned_agents", return_value=assigned), patch(
            "frappe.sendmail"
        ) as sendmail:
            ticket = self.raise_ticket(cc, bcc)
        return ticket, [call.kwargs for call in sendmail.call_args_list]

    def make_agent_email(self, prefix: str) -> tuple[str, str]:
        agent = make_agent(unique_email(prefix))
        return agent, frappe.db.get_value("User", agent, "email")

    def test_copy_goes_to_the_assigned_agent_with_a_link(self):
        agent, agent_email = self.make_agent_email("copy_agent")
        _, cc_agent_email = self.make_agent_email("cc_agent")
        ticket, mails = self.raise_copied_ticket([cc_agent_email], agents=[agent])

        self.assertEqual(len(mails), 1, "everyone can open the ticket")
        mail = mails[0]
        self.assertEqual(mail["recipients"], [agent_email])
        self.assertEqual(mail["cc"], [self.raised_by, cc_agent_email])
        self.assertEqual(mail["reply_to"], SENDER.email_id)
        self.assertIn(f"/helpdesk/tickets/{ticket}", mail["message"])
        self.assertIn("Printer is down", mail["message"])
        self.assertTrue(mail["subject"].endswith(f"(#{ticket})"))
        message = self.first_message(ticket)
        self.assertEqual(message.recipients, agent_email)
        # agent replies thread under the linked copy
        self.assertEqual(mail["message_id"], message.message_id)

    def test_people_without_access_get_a_separate_copy_without_the_link(self):
        agent, _ = self.make_agent_email("copy_agent")
        _, cc_agent_email = self.make_agent_email("cc_agent")
        outsider, hidden = unique_email("cc"), unique_email("bcc")
        ticket, mails = self.raise_copied_ticket(
            [cc_agent_email, outsider], [hidden], agents=[agent]
        )

        linked, plain = mails
        self.assertEqual(linked["cc"], [self.raised_by, cc_agent_email])
        self.assertEqual(linked["bcc"], [])
        self.assertEqual((plain["recipients"], plain["bcc"]), ([outsider], [hidden]))
        self.assertNotIn("/helpdesk/tickets/", plain["message"])
        self.assertIn("Printer is down", plain["message"])
        self.assertTrue(plain["subject"].endswith(f"(#{ticket})"))
        message = self.first_message(ticket)
        self.assertEqual(message.cc, f"{cc_agent_email}, {outsider}")
        self.assertEqual(message.bcc, hidden)

    def test_with_no_agent_assigned_the_copy_goes_to_the_requester(self):
        _, mails = self.raise_copied_ticket([unique_email("cc")])
        self.assertEqual(mails[0]["recipients"], [self.raised_by])
        self.assertEqual(mails[0]["cc"], [])

    def test_no_cc_or_bcc_sends_no_copy(self):
        with patch("frappe.sendmail") as sendmail:
            ticket = self.raise_ticket()
        sendmail.assert_not_called()
        self.assertFalse(self.first_message(ticket).message_id)

    def test_skipped_email_workflow_keeps_the_cc_but_sends_nothing(self):
        cc = [unique_email("cc")]
        with change_settings("HD Settings", {"skip_email_workflow": 1}), patch(
            "frappe.sendmail"
        ) as sendmail:
            ticket = self.raise_ticket(cc)
        sendmail.assert_not_called()
        self.assertEqual(self.first_message(ticket).cc, cc[0])

    def test_bad_addresses_are_refused(self):
        too_many = [unique_email("cc") for _ in range(MAX_COPY_ADDRESSES + 1)]
        smuggled = [f"{unique_email('a')}, {unique_email('b')}"]
        for cc in (
            ["not-an-email"],
            smuggled,
            [smuggled[0].replace(",", ";")],
            too_many,
        ):
            with self.subTest(cc=cc), patch("frappe.sendmail") as sendmail:
                with self.assertRaises(frappe.ValidationError):
                    self.raise_ticket(cc)
                sendmail.assert_not_called()

    def test_duplicate_and_blank_addresses_are_dropped(self):
        email = unique_email("cc")
        _, mails = self.raise_copied_ticket([email, f" {email} ", ""])
        self.assertEqual(mails[-1]["recipients"], [email])

    def test_a_customer_reply_with_cc_sends_a_threaded_copy(self):
        agent, _ = self.make_agent_email("reply_agent")
        ticket, _mails = self.raise_copied_ticket([], agents=[agent])
        cc = [unique_email("reply_cc")]
        doc = frappe.get_doc("HD Ticket", ticket)
        assigned = [frappe._dict(name=agent)]
        frappe.set_user(self.customer)
        try:
            with patch.object(
                HDTicket, "sender_email", return_value=SENDER
            ), patch.object(
                HDTicket, "get_assigned_agents", return_value=assigned
            ), patch(
                "frappe.sendmail"
            ) as sendmail:
                doc.create_communication_via_contact("<p>Still broken</p>", cc=cc)
        finally:
            frappe.set_user("Administrator")

        mail = sendmail.call_args.kwargs
        self.assertEqual(
            mail["recipients"], cc, "an outsider gets the copy without a link"
        )
        self.assertIn("replied on ticket", mail["message"])
        self.assertIn("Still broken", mail["message"])
        self.assertEqual(self.first_message(ticket).cc, cc[0])

    def test_a_reply_refuses_bad_cc(self):
        ticket, _ = self.raise_copied_ticket([])
        doc = frappe.get_doc("HD Ticket", ticket)
        with self.assertRaises(frappe.ValidationError):
            doc.create_communication_via_contact("<p>Hi</p>", cc=["not-an-email"])
