import frappe
from frappe import _
from frappe.desk.form import activity, load
from frappe.utils import get_email_address, parse_addr, split_emails
from frappe.utils.user import is_website_user

from helpdesk.utils import is_agent

# Who else an email went to; a customer never sees it, so the response must not carry it.
RECIPIENT_FIELDS = ("to", "cc", "bcc")
OWN_RECIPIENT_FIELDS = ("cc", "bcc")


@frappe.whitelist()
def get_activity_timeline(
    doctype: str,
    name: str | int,
    visible_types: list[str | dict[str, list[str]]] | str | None = None,
) -> dict:
    """Desk's activity timeline for a document, minus email recipients for customers.
    On HD Ticket, non-agents get email rows without to, cc and bcc."""
    result = activity.get_activity_timeline(doctype, name, visible_types)
    return strip_recipients(doctype, result)


@frappe.whitelist()
def get_more_email_activities(doctype: str, name: str | int, start: int) -> dict:
    """Desk's email activities from `start`, without recipients for customers.
    On HD Ticket, non-agents get them without to, cc and bcc."""
    result = activity.get_more_email_activities(doctype, name, start)
    return strip_recipients(doctype, result)


def strip_recipients(doctype: str, result: dict) -> dict:
    """Drop email recipients for customers. Their own emails keep the Cc and Bcc
    they chose; others show the customer alone as To, if it reached them."""
    if doctype != "HD Ticket" or is_agent():
        return result
    viewer = {frappe.session.user, get_email_address()}
    for row in result["activities"]:
        if row["type"] != "email":
            continue
        data = row["data"]
        own = row.get("author", {}).get("email") in viewer
        reached = viewer & email_addresses(data.get("to"), data.get("cc"))
        for field in RECIPIENT_FIELDS:
            if not (own and field in OWN_RECIPIENT_FIELDS):
                data.pop(field, None)
        if not own and reached:
            data["to"] = get_email_address()
    return result


def email_addresses(*fields: str | None) -> set[str]:
    """Bare addresses in comma-separated recipient fields."""
    return {
        parse_addr(entry)[1] for field in fields for entry in split_emails(field or "")
    }


# The desk form loaders send docinfo (recipients, assignments, versions); customers have no desk form.
@frappe.whitelist()
def getdoc(doctype: str, name: str | int):
    """Desk's getdoc (document plus docinfo), refused on HD Ticket to non-agents."""
    deny_ticket_form_to_customers(doctype)
    return load.getdoc(doctype, name)


@frappe.whitelist()
def getdoctype(doctype: str, with_parent: int | bool = False):
    """Desk's getdoctype: a doctype's meta, with its linked doctypes and scripts.
    Portal users asking for HD Ticket get only its own meta."""
    if doctype != "HD Ticket" or not is_website_user():
        return load.getdoctype(doctype, with_parent)
    frappe.response.docs.append(frappe.get_meta(doctype).as_dict(no_nulls=True))


@frappe.whitelist()
def get_docinfo(
    doc: str | dict | None = None,
    doctype: str | None = None,
    name: str | int | None = None,
):
    """Desk's docinfo for a document: versions, assignments, emails and more.
    Refused on HD Ticket to non-agents."""
    if isinstance(doc, dict):
        doctype = doctype or doc.get("doctype")
    deny_ticket_form_to_customers(doctype)
    return load.get_docinfo(doc, doctype, name)


@frappe.whitelist()
def get_communications(
    doctype: str, name: str | int, start: str | int = 0, limit: str | int = 20
):
    """Desk's communications for a document, `limit` of them from `start`.
    Refused on HD Ticket to non-agents."""
    deny_ticket_form_to_customers(doctype)
    return load.get_communications(doctype, name, start, limit)


def deny_ticket_form_to_customers(doctype: str | None) -> None:
    if doctype == "HD Ticket" and not is_agent():
        frappe.throw(_("Not permitted"), frappe.PermissionError)
