from frappe.tests import IntegrationTestCase

from helpdesk.overrides.activity import strip_recipients
from helpdesk.test_utils import create_user, unique_email


class TestCustomerRecipients(IntegrationTestCase):
    def test_a_customer_sees_only_the_cc_they_chose(self):
        customer = create_user(unique_email("recipients-customer")).name
        result = {
            "activities": [
                {
                    "type": "email",
                    "author": {"email": customer},
                    "data": {
                        "to": "support@example.com",
                        "cc": "friend@example.com",
                        "bcc": "boss@example.com",
                    },
                },
                {
                    "type": "email",
                    "author": {"email": "agent@example.com"},
                    "data": {"to": customer, "cc": "manager@example.com", "bcc": ""},
                },
            ]
        }

        with self.set_user(customer):
            strip_recipients("HD Ticket", result)

        own, reply = (row["data"] for row in result["activities"])
        self.assertEqual(own, {"cc": "friend@example.com", "bcc": "boss@example.com"})
        self.assertEqual(reply, {"to": customer})
