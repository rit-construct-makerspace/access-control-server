import { centsToDollarString } from "../currency/currency.js";
import { noteValue } from "./emailTemplateDefaults.js";
import { escapeHtml, renderEmailTemplate, RenderedEmail } from "./emailTemplateEngine.js";

type Template = { subject: string, body: string };

export type ExpiryDescription = {
    type: "expiry" | "warning",
    modules: { name: string, link: string }[],
}

export type BalanceChangeInfo = {
    amount: number
    type: "credit" | "charge"
    desc: string
    /** account balance after the change, in cents */
    balance: number
}

export interface ReservationStatusInfo {
    status: "approved" | "denied" | "cancelled";
    firstName: string;
    equipmentName: string;
    /** epoch ms */
    start: number;
    end: number;
    /** optional message from staff */
    note?: string;
}

const today = () => new Date().toLocaleDateString();

export function buildHoldPlacedEmail(template: Template, reason: string): RenderedEmail {
    return renderEmailTemplate(template, { date: today(), reason });
}

const appUrl = () => process.env.VITE_URL ?? "";

export function buildWelcomeEmail(template: Template, firstName: string): RenderedEmail {
    return renderEmailTemplate(template, { firstName, appUrl: appUrl() });
}

export function buildForgotIdEmail(template: Template, firstName: string, makerspace: string): RenderedEmail {
    return renderEmailTemplate(template, { firstName, makerspace, date: today() });
}

export function buildAccountInviteEmail(template: Template): RenderedEmail {
    return renderEmailTemplate(template, { appUrl: appUrl() });
}

export function buildCreditsPendingEmail(template: Template, amountCents: number, reason: string): RenderedEmail {
    return renderEmailTemplate(template, { amount: centsToDollarString(amountCents), reason, appUrl: appUrl() });
}

export function buildBalanceChangeEmail(template: Template, info: BalanceChangeInfo): RenderedEmail {
    return renderEmailTemplate(template, {
        date: today(),
        action: info.type === "credit" ? "credited" : "charged",
        amount: centsToDollarString(info.amount),
        balance: centsToDollarString(info.balance),
        reason: info.desc,
    });
}

export function buildTrainingExpiryEmail(template: Template, desc: ExpiryDescription): RenderedEmail {
    const warning = desc.type === "warning";
    return renderEmailTemplate(template, {
        date: today(),
        kind: warning ? "Warning" : "Notice",
        subject_kind: warning ? "Trainings Expiring Soon" : "Training Expiry Notice",
        status: warning ? "The following trainings will expire in 1 week" : "The following trainings have expired",
        trainings: {
            text: desc.modules.map((m) => `- ${m.name}: ${m.link}`).join("\n"),
            html: `<ul>${desc.modules.map((m) => `<li><a href="${escapeHtml(m.link)}">${escapeHtml(m.name)}</a></li>`).join("")}</ul>`,
        },
    });
}

const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
});

export function buildReservationStatusEmail(template: Template, info: ReservationStatusInfo): RenderedEmail {
    return renderEmailTemplate(template, {
        firstName: info.firstName,
        equipmentName: info.equipmentName,
        status: info.status,
        Status: `${info.status[0].toUpperCase()}${info.status.slice(1)}`,
        when: `${formatter.format(info.start)} to ${formatter.format(info.end)}`,
        note: noteValue(info.note ?? ""),
    });
}
