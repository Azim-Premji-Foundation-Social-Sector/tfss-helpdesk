/** Master copy: TFSS_Support_Process_SLA_Escalation.pdf. Edit here when the PDF changes. */
export const SUPPORT_HUB = {
  process: {
    purpose:
      "Every ticket is tracked to closure, and unresolved issues stay separate from new requests.",
    coreRule:
      "never close a ticket just to reduce the backlog if the original issue is unresolved.",
    statusIntro:
      "Helpdesk uses five statuses. Open and Replied switch automatically; agents set Pending with Requestor by hand, only when they ask the requestor for something.",
    statuses: [
      ["Open", "In Progress", "Running", "New ticket, or the requestor has replied"],
      ["Replied", "In Progress", "Running", "An agent sent a reply or update (set automatically)"],
      [
        "Pending with Requestor",
        "Awaiting Your Response",
        "Paused",
        "An agent asked the requestor for information (set manually)",
      ],
      [
        "Resolved",
        "Resolved – Please Verify",
        "Stopped",
        "Fix done and tested; requestor verifies within 7 days",
      ],
      [
        "Closed",
        "Closed",
        "Stopped",
        "Confirmed fixed, or no reply within 7 days of resolution",
      ],
    ],
    statusNote:
      "When the requestor replies on a Pending with Requestor or Resolved ticket, it moves back to Open automatically.",
    requestTypes: ["Bug", "Support", "Data Correction", "New Implementation"],
    roles: [
      {
        name: "Requestor",
        items: [
          "Raise one ticket per issue, with steps to reproduce, screenshots, and expected vs actual result.",
          "Reply to questions from support or the developer promptly.",
          "After resolution, confirm the fix, or reply on the same ticket within 7 days if the issue persists. Once a ticket is closed, it cannot be reopened from the portal: raise a new ticket and mention the closed ticket number as a reference.",
          "For anything outside the original scope, raise a new ticket and reference the old ticket number.",
        ],
      },
      {
        name: "Support",
        items: [
          "Check the ticket for missing details and duplicates; ask the requestor for clarification if needed.",
          "Can change the request type and ticket priority, and assign the ticket to the right developer or team.",
          "Follow up on delays and keep the requestor informed. Set the status to Pending with Requestor only when asking the requestor for information.",
          "Own closure: close on confirmation, or after 7 days with no reply.",
        ],
      },
      {
        name: "Developer",
        items: [
          "Investigate and identify the cause; ask support for more information if needed.",
          "Can change the request type and ticket priority.",
          "Fix and test before marking Resolved.",
          "Flag scope changes, dependencies, risks or delays to support.",
          "Resolve every ticket with the standard resolution reply (see Resolving a ticket).",
        ],
      },
    ],
    resolveIntro:
      "Every ticket is resolved with the saved reply “Standard Resolution Comments for Tickets”. It takes under a minute per ticket and saves everyone time on follow-ups.",
    resolveSteps: [
      "Open the ticket and click Reply, not Comment. Comments are not visible to the requestor.",
      "Click the icon in the reply editor and select “Standard Resolution Comments for Tickets”.",
      "Fill in the Fix Applied and Impact on Records details.",
      "Click Send. The ticket status is set to Resolved automatically.",
    ],
    afterIntro:
      "Resolved tickets close on confirmation, or automatically after 7 days with no reply.",
    after: [
      ["Requestor confirms the fix", "Support closes the ticket"],
      ["No reply after 7 days", "Ticket closes automatically with a comment"],
      [
        "Original issue persists",
        "Before closure: requestor replies on the same ticket and it reopens. After closure: requestor raises a new ticket referencing the closed one; the new ticket is tracked separately and the closed ticket stays closed",
      ],
      ["New request outside scope", "New ticket, linked to the old one"],
      [
        "Requestor reopens the same ticket with a different issue or implementation request",
        "Support individual or developer decides whether a new ticket is needed",
      ],
      ["Waiting on requestor information", "Status Pending with Requestor; support follows up"],
    ],
  },
  sla: {
    intro:
      "These are the targets configured in the TFSS SLA in Helpdesk. Times count working hours only, based on the SLA’s working hours and holiday list, and the clock pauses while a ticket is Pending with Requestor.",
    rows: [
      ["Urgent", "1 hour", "8 hours", "Same working day"],
      ["High", "8 hours", "45 hours", "5 working days"],
      ["Medium (default)", "12 hours", "54 hours", "6 working days"],
      ["Low", "24 hours", "63 hours", "7 working days"],
    ],
    notes: [
      "Working hours are 9:00–18:00, Monday to Friday (9 hours a day), excluding holidays in the Default holiday list.",
      "New tickets start as Medium. Support confirms or changes the priority during initial review.",
      "Full SLA document: Helpdesk SLA (SharePoint)",
    ],
  },
  esc: {
    intro:
      "Applies to all Helpdesk tickets except Implementation Requests, which developers handle alongside their other work. Timings are based on the TFSS SLA, so escalation only happens after the SLA has been missed.",
    daysNote:
      "All days are working days (9:00–18:00, Monday to Friday, excluding holidays).",
    rows: [
      ["Urgent / Critical bug", "8 hrs (same day)", "Before 2 hrs", "At 8 hrs", "Next business day"],
      ["High", "5 working days", "When SLA is due (day 5)", "Day 6", "Day 10"],
      ["Medium", "6 working days", "When SLA is due (day 6)", "Day 7", "Day 10"],
      ["Low", "7 working days", "When SLA is due (day 7)", "Day 8", "Day 10"],
    ],
    flows: [
      {
        title: "Urgent / critical bug tickets",
        prio: "Urgent",
        steps: [
          "Support Individual sends the first response to the requestor.",
          "The TFSS team starts working on the fix.",
          "Before 2 hours: Support Individual follows up with the team.",
          "Not resolved within 8 working hours: 1st escalation to the Supervisor / Manager.",
          "Not resolved by the next business day: 2nd escalation to the Skip-level Manager.",
          "Support Individual keeps following up until the ticket is resolved, then closes it.",
        ],
      },
      {
        title: "High, Medium and Low tickets",
        prio: "High",
        steps: [
          "Support Individual sends the first response to the requestor.",
          "The TFSS team works towards the resolution date.",
          "When the resolution SLA is due: Support Individual follows up with the team.",
          "Not resolved by the next working day after the SLA is due (High day 6, Medium day 7, Low day 8): 1st escalation to the Supervisor / Manager.",
          "Not resolved by Day 10: 2nd escalation to the Skip-level Manager.",
          "Support Individual keeps following up until the ticket is resolved, then closes it.",
        ],
      },
    ],
    remember: [
      "The first response to the requestor is sent by the Support Individual. Agents focus on the resolution date.",
      "Before any escalation, the Support Individual follows up with the team: urgent tickets before 2 hours, other tickets when the resolution SLA is due.",
    ],
  },
};

export const HUB_TABS = [
  { value: "process", label: "Support Process" },
  { value: "sla", label: "SLA Matrix" },
  { value: "esc", label: "Escalation Matrix" },
];
export type HubTab = "process" | "sla" | "esc";
