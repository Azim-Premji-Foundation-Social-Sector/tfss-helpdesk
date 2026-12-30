import frappe
from frappe.tests import IntegrationTestCase

from helpdesk.api.tfss_dashboard import PROJECT_DOCTYPE, get_ticket_preview, get_tickets
from helpdesk.test_utils import create_agent, create_user, make_ticket, unique_email


class TestTfssDashboard(IntegrationTestCase):
    def setUp(self) -> None:
        self.agent = create_agent(unique_email("dashboard-agent"))
        self.ticket = make_ticket(subject=f"Dashboard {frappe.generate_hash(length=6)}")

    def test_agent_gets_tickets_with_dashboard_fields(self) -> None:
        with self.set_user(self.agent.name):
            result = get_tickets()
        row = next(t for t in result["tickets"] if t.name == self.ticket.name)
        self.assertEqual(row.subject, self.ticket.subject)
        for field in ("status", "priority", "_assign", "resolution_by", "ticket_type"):
            self.assertIn(field, row)
        self.assertIn("has_categories", result)

    def test_non_agent_is_refused(self) -> None:
        user = create_user(unique_email("dashboard-guest"))
        with self.set_user(user.name), self.assertRaises(frappe.PermissionError):
            get_tickets()

    def test_preview_gives_plain_text_description(self) -> None:
        frappe.db.set_value(
            "HD Ticket", self.ticket.name, "description", "<p>Printer is down</p>"
        )
        with self.set_user(self.agent.name):
            preview = get_ticket_preview(self.ticket.name)
        self.assertEqual(preview["description"], "Printer is down")

    def test_preview_refuses_non_agents(self) -> None:
        user = create_user(unique_email("preview-guest"))
        with self.set_user(user.name), self.assertRaises(frappe.PermissionError):
            get_ticket_preview(self.ticket.name)

    def test_linked_project_details_are_returned(self) -> None:
        if not frappe.get_meta("HD Ticket").has_field("project"):
            self.skipTest("Tickets have no project field on this site")
        project = frappe.get_doc(
            {
                "doctype": PROJECT_DOCTYPE,
                "project_name": f"Dashboard {frappe.generate_hash(length=6)}",
                "program_area": "Health",
            }
        ).insert(ignore_permissions=True)
        frappe.db.set_value("HD Ticket", self.ticket.name, "project", project.name)

        with self.set_user(self.agent.name):
            result = get_tickets()
        self.assertEqual(result["projects"][project.name].program_area, "Health")
