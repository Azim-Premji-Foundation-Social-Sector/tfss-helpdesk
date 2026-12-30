import frappe
from frappe.tests import IntegrationTestCase
from frappe.tests.utils import change_settings

from helpdesk.helpdesk.doctype.hd_ticket.api import get_desk_reply_cc, get_reply_cc
from helpdesk.test_utils import create_agent, make_ticket, unique_email


class TestReplyCc(IntegrationTestCase):
    def test_reply_cc_is_the_latest_cc_minus_the_excluded(self):
        communications = [
            {"cc": "old@example.com"},
            {"cc": "new@example.com, agent@example.com"},
            {"cc": ""},
        ]
        self.assertEqual(
            get_reply_cc(communications, ["agent@example.com"]), ["new@example.com"]
        )

    def test_reply_cc_is_empty_without_any_cc(self):
        self.assertEqual(get_reply_cc([{"cc": None}, {}], []), [])

    def test_desk_reply_cc_drops_the_replying_agent_and_the_requester(self):
        agent = create_agent(unique_email("reply-cc-agent"))
        requester = unique_email("reply-cc-requester")
        ticket = make_ticket(subject="Reply Cc", raised_by=requester)
        frappe.get_doc(
            {
                "doctype": "Communication",
                "communication_type": "Communication",
                "sent_or_received": "Received",
                "subject": "Re: Reply Cc",
                "sender": requester,
                "cc": f"{requester}, colleague@example.com, {agent.name}",
                "reference_doctype": "HD Ticket",
                "reference_name": ticket.name,
            }
        ).insert(ignore_permissions=True)

        # every agent may open every ticket, whatever its team
        unrestricted = {"restrict_tickets_by_agent_group": 0}
        with change_settings("HD Settings", unrestricted), self.set_user(agent.name):
            self.assertEqual(get_desk_reply_cc(ticket.name), ["colleague@example.com"])
