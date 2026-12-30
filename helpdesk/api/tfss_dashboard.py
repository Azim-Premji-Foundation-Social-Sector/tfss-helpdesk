import re

import frappe
from frappe.core.utils import html2text

from helpdesk.utils import agent_only

TICKET_FIELDS = [
    "name",
    "subject",
    "status",
    "priority",
    "agent_group",
    "_assign",
    "creation",
    "modified",
    "raised_by",
    "response_by",
    "resolution_by",
    "first_responded_on",
    "resolution_date",
    "ticket_type",
]
# Custom fields that only some sites have; the dashboard falls back without them.
OPTIONAL_TICKET_FIELDS = ["custom_main_category", "custom_sub_category", "project"]
PROJECT_DOCTYPE = "Project Details"
PREVIEW_TEXT_LIMIT = 4000
PROJECT_FIELDS = [
    "name",
    "partner_name",
    "program_area",
    "managed_by",
    "functional_status",
    "prod_site_link",
    "uat_site_link",
    "user_guide_link",
]


@frappe.whitelist()
@agent_only
def get_tickets() -> dict:
    """Every ticket the agent may read, with the Project Details they link to.
    The dashboard filters and counts in the browser, as the TFSS web page did."""
    meta = frappe.get_meta("HD Ticket")
    optional = [field for field in OPTIONAL_TICKET_FIELDS if meta.has_field(field)]
    tickets = frappe.get_list(
        "HD Ticket",
        fields=TICKET_FIELDS + optional,
        order_by="creation desc",
        limit_page_length=0,
    )
    return {
        "tickets": tickets,
        "projects": get_projects({ticket.get("project") for ticket in tickets}),
        "has_categories": "custom_main_category" in optional,
    }


def get_projects(names: set) -> dict:
    """Project Details by name, for the projects the tickets link to."""
    names.discard(None)
    if not names or not frappe.db.exists("DocType", PROJECT_DOCTYPE):
        return {}
    rows = frappe.get_list(
        PROJECT_DOCTYPE,
        filters={"name": ["in", list(names)]},
        fields=PROJECT_FIELDS,
        limit_page_length=0,
    )
    return {row.name: row for row in rows}


@frappe.whitelist()
@agent_only
def get_ticket_preview(ticket: str) -> dict:
    """The ticket's description as plain text, for the dashboard's ticket popup."""
    frappe.has_permission("HD Ticket", "read", ticket, throw=True)
    return {
        "description": plain_text(
            frappe.db.get_value("HD Ticket", ticket, "description")
        )
    }


def plain_text(html: str | None) -> str:
    text = html2text(html or "", wrap=False)
    return re.sub(r"\n\s*\n", "\n\n", text).strip()[:PREVIEW_TEXT_LIMIT]
