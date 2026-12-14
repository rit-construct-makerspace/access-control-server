import { TemplateValues } from "./emailTemplateEngine.js";

export type EmailTemplateKey =
    | "hold_placed" | "cc_balance_change" | "training_expiry" | "reservation_status"
    | "welcome" | "account_invite" | "credits_pending" | "forgot_id";

export interface EmailTemplateVariable {
    name: string;
    description: string;
    example: string;
}

export interface EmailTemplateDefinition {
    key: EmailTemplateKey;
    name: string;
    description: string;
    variables: EmailTemplateVariable[];
    defaultSubject: string;
    defaultBody: string;
}

export const EMAIL_TEMPLATES: EmailTemplateDefinition[] = [
    {
        key: "hold_placed",
        name: "Hold Placed",
        description: "Sent to a user when a hold is placed on their account.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "reason", description: "Reason given for the hold", example: "Unpaid print fees" },
        ],
        defaultSubject: "MakeACS: Account Hold Notification",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/63576cad-6ffb-4da0-9f31-5d1ebf251c64)

# Account Hold Notification

This is a notification that your MakeACS account was restricted on {{date}} for the following reason;

> {{reason}}

With a hold on your account, you will be unable to;

* Access any makerspace resources
* Use any equipment, tools, etc.
* Create reservations

Please contact professional staff at [contact@example.com](mailto:contact@example.com) for more information.`,
    },
    {
        key: "cc_balance_change",
        name: "Construct Credit Balance Change",
        description: "Sent to a user when their Construct Credit balance is adjusted.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "action", description: "\"credited\" or \"charged\"", example: "credited" },
            { name: "amount", description: "Amount of the change", example: "$5.00" },
            { name: "balance", description: "The account's total Construct Credit balance after the change", example: "$12.50" },
            { name: "reason", description: "Reason for the change", example: "Refund for failed print" },
        ],
        defaultSubject: "MakeACS: Balance Adjusted",
        defaultBody: `![image](https://demo.makeacs.com/api/uploads/5024da65-9745-43ff-aa45-27154d67bd19)

# Account Balance Change Notice

This is an automated email to notify you that your MakeACS Construct Credit Balance was **{{action}}** in the amount of **{{amount}}** for the following reason;

> {{reason}}

This brings your total Construct Credit Balance to **{{balance}}**.`,
    },
    {
        key: "training_expiry",
        name: "Training Expiry",
        description: "Sent to a user when trainings have expired or are about to expire.",
        variables: [
            { name: "date", description: "Today's date", example: "12/11/2026" },
            { name: "kind", description: "\"Notice\" for expired trainings, \"Warning\" for upcoming expiry", example: "Notice" },
            { name: "subject_kind", description: "Subject wording: \"Training Expiry Notice\" or \"Trainings Expiring Soon\"", example: "Training Expiry Notice" },
            { name: "status", description: "Sentence introducing the list of trainings", example: "The following trainings have expired" },
            { name: "trainings", description: "Bulleted list of links to the affected trainings", example: "Laser Cutter Safety" },
        ],
        defaultSubject: "MakeACS: {{subject_kind}} - {{date}}",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/6cd6943a-9952-4fb2-bc86-7130f2675082)

# {{subject_kind}}

Safety-related trainings in MakeACS expire regularly in accordance with EHS policy.

{{status}}:

{{trainings}}

To maintain access to equipment, you must re-complete the above-linked trainings. Please note, you will **not** have to complete any in-person sign-off or similar to maintain access.`,
    },
    {
        key: "reservation_status",
        name: "Reservation Status",
        description: "Sent to a user when their equipment reservation is approved, denied or cancelled.",
        variables: [
            { name: "firstName", description: "The user's preferred name from sign-up (their first name if none was given)", example: "Alex" },
            { name: "equipmentName", description: "Name of the reserved equipment", example: "Laser Cutter" },
            { name: "status", description: "\"approved\", \"denied\" or \"cancelled\"", example: "approved" },
            { name: "Status", description: "Same as status, capitalized (for subjects)", example: "Approved" },
            { name: "when", description: "Start and end time of the reservation", example: "Friday, December 18 at 1:00 PM to Friday, December 18 at 3:00 PM" },
            { name: "note", description: "Optional note from staff, blank when there is none", example: "See you then!" },
        ],
        defaultSubject: "MakeACS: Reservation {{Status}} - {{equipmentName}}",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/8857e11f-75ae-4121-b040-e2ba658a2f82)

## Update on Your {{equipmentName}} Reservation

Hi {{firstName}},

This email is a notice that your reservation request for **{{when}}** for the **{{equipmentName}}** has been **{{status}}**.

{{note}}

Questions? Email [contact@example.com](mailto:contact@example.com).`,
    },
    {
        key: "welcome",
        name: "Welcome",
        description: "Sent to every new user when their account is first created or claimed by logging in.",
        variables: [
            { name: "firstName", description: "The user's first name", example: "Alex" },
            { name: "appUrl", description: "Link to the MakeACS website", example: "https://demo.makeacs.com" },
        ],
        defaultSubject: "Welcome to MakeACS!",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/63576cad-6ffb-4da0-9f31-5d1ebf251c64)

# Welcome to MakeACS, {{firstName}}!

Your account is ready. Here is how things work:

* Complete any trainings required for the equipment you want to use
* Link your ID card so you can access the makerspace
* Check your Construct Credit balance and reservations from [the website]({{appUrl}})

Questions? Email [contact@example.com](mailto:contact@example.com).`,
    },
    {
        key: "account_invite",
        name: "Account Invite",
        description: "Sent when staff create an account for someone who has not logged in yet.",
        variables: [
            { name: "appUrl", description: "Link to log in to the MakeACS website", example: "https://demo.makeacs.com" },
        ],
        defaultSubject: "MakeACS: Finish Setting Up Your Account",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/63576cad-6ffb-4da0-9f31-5d1ebf251c64)

# Finish Setting Up Your Account

An account has been created for you on MakeACS. To finish setting it up, [log in]({{appUrl}}) with this email address.`,
    },
    {
        key: "credits_pending",
        name: "Credits Pending",
        description: "Sent when Construct Credits are issued to an email that has no account yet.",
        variables: [
            { name: "amount", description: "Total credits waiting for the user", example: "$5.00" },
            { name: "reason", description: "Reason(s) the credits were issued", example: "Class lab fee" },
            { name: "appUrl", description: "Link to log in to the MakeACS website", example: "https://demo.makeacs.com" },
        ],
        defaultSubject: "MakeACS: You Have Credits Waiting",
        defaultBody: `![image](https://demo.makeacs.com/api/uploads/5024da65-9745-43ff-aa45-27154d67bd19)

# You Have Credits Waiting

You were issued **{{amount}}** in MakeACS Construct Credits for the following reason;

> {{reason}}

Create your account by [logging in]({{appUrl}}) with this email address to claim them.`,
    },
    {
        key: "forgot_id",
        name: "Forgot ID",
        description: "Sent to a user when staff remind them they left their ID card behind.",
        variables: [
            { name: "firstName", description: "The user's first name", example: "Alex" },
            { name: "makerspace", description: "Name of the makerspace the reminder was sent from", example: "The Shed" },
            { name: "date", description: "Today's date", example: "12/11/2026" },
        ],
        defaultSubject: "MakeACS: You Forgot Your ID",
        defaultBody: `![MakeACS Logo](https://demo.makeacs.com/api/uploads/63576cad-6ffb-4da0-9f31-5d1ebf251c64)

# You Forgot Your ID

Hi {{firstName}},

You forgot your ID card in the {{makerspace}} makerspace today, {{date}}.

Speak to staff in {{makerspace}} to retrieve your ID. If you do not claim it within 4 days, it will be turned over to Public Safety for disposal.

Questions? Email [contact@example.com](mailto:contact@example.com).`,
    },
];

export function getTemplateDefinition(key: string): EmailTemplateDefinition | undefined {
    return EMAIL_TEMPLATES.find((t) => t.key === key);
}

export function exampleValues(def: EmailTemplateDefinition): TemplateValues {
    const values: TemplateValues = {};
    for (const v of def.variables) {
        if (v.name === "trainings") {
            values[v.name] = { text: `- ${v.example}`, html: `<ul><li><a href="#">${v.example}</a></li></ul>` };
        } else if (v.name === "note") {
            values[v.name] = noteValue(v.example);
        } else {
            values[v.name] = v.example;
        }
    }
    return values;
}

/** Staff note shown as a quote, or nothing when empty */
export function noteValue(note: string): TemplateValues[string] {
    const trimmed = note.trim();
    if (trimmed === "") return { text: "", html: "" };
    const escaped = trimmed.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return {
        text: `Note from staff:\n${trimmed}`,
        html: `<p>Note from staff:</p><blockquote style="white-space: pre-wrap;">${escaped}</blockquote>`,
    };
}
