import FormData from "form-data";
import * as Mailgun from "mailgun.js"
import { generateReceiptEmail } from "./receipt-template.js"
import {
    BalanceChangeInfo, ExpiryDescription, ReservationStatusInfo,
    buildAccountInviteEmail, buildCreditsPendingEmail, buildForgotIdEmail, buildWelcomeEmail,
    buildBalanceChangeEmail, buildHoldPlacedEmail, buildReservationStatusEmail, buildTrainingExpiryEmail
} from "./emailContent.js";
import { getEmailTemplate } from "../../database/repositories/SiteSettings/EmailTemplatesRepository.js";
const mailgun = new Mailgun.default(FormData);
const mg = mailgun.client({
    username: 'api',
    key: process.env.MAILGUN_API_KEY || 'key-yourkeyhere',
    // Defaults to the US API; EU accounts need https://api.eu.mailgun.net
    url: process.env.MAILGUN_API_URL || "https://api.mailgun.net",
});
const MAIL_DOMAIN = process.env.MAIL_DOMAIN ?? "";


type MessageSendResult = {
    id?: string;
    message?: string;
    status: number;
    details?: string;
}
const OVERRIDE_EMAIL_TARGET = process.env.OVERRIDE_EMAIL_TARGET;
// Public address shown as the sender name and used for replies
const MAIL_FROM_ADDRESS = process.env.MAIL_FROM_ADDRESS?.trim() || undefined;
// Comma separated list of addresses that get a copy of every email
const MAIL_BCC_ADDRESSES = (process.env.MAIL_BCC_ADDRESSES ?? "").split(",").map((a) => a.trim()).filter((a) => a !== "");


export async function send_generic_email(args: { fromAccount: string, to: string[], subject: string, htmlContent: string, textContent: string }): Promise<MessageSendResult> {
    if (process.env.NODE_ENV !== "development") {
        let emailAddresses = args.to
        if (OVERRIDE_EMAIL_TARGET) {
            emailAddresses = [OVERRIDE_EMAIL_TARGET];
        }
        return mg.messages.create(MAIL_DOMAIN, {
            from: MAIL_FROM_ADDRESS
                ? `${MAIL_FROM_ADDRESS} <${args.fromAccount}@${MAIL_DOMAIN}>`
                : `${args.fromAccount}@${MAIL_DOMAIN}`,
            bcc: MAIL_BCC_ADDRESSES,
            to: emailAddresses,
            subject: args.subject,
            text: args.textContent,
            html: args.htmlContent,
            ...(MAIL_FROM_ADDRESS ? { "h:Reply-To": MAIL_FROM_ADDRESS } : {})
        });
    } else {
        console.log("NOT SENDING EMAIL BC DEV ENVIRONMENT: ", args);
        console.log(args.htmlContent);

        return { status: 500 };
    }
}


/**
 * Send an email describing a transaction of tigerbucks and or construct credits
 * @param subjectInfo info for the subject line. will appear as "RIT SHED Receipt - ${subjectInfo} - Date"
 * @param transaction the transaction information to generate a receipt for
 */
export async function send_transaction_email(transactionId: number) {
    const content = await generateReceiptEmail(transactionId);
    if (content == undefined) {
        console.error("Failed to create transaction receipt, id =", transactionId);
        return;
    }
    const emailAddress = content.to;

    await send_generic_email({
        fromAccount: 'receipts',
        to: [emailAddress],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html
    }).catch((err: any) => { console.error("Error sending receipt email", err) });
}



export async function send_training_expiry_email(email: string, desc: ExpiryDescription) {
    const content = buildTrainingExpiryEmail(await getEmailTemplate("training_expiry"), desc);
    send_generic_email({
        fromAccount: "training",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    })
}

export async function send_cc_balance_change_email(email: string, desc: BalanceChangeInfo) {
    const content = buildBalanceChangeEmail(await getEmailTemplate("cc_balance_change"), desc);
    send_generic_email({
        fromAccount: "cc",
        to: [email], 
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    })
}

export async function send_reservation_status_email(email: string, info: ReservationStatusInfo) {
    const content = buildReservationStatusEmail(await getEmailTemplate("reservation_status"), info);
    return send_generic_email({
        fromAccount: "reservations",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    }).catch((err: any) => { console.error("Error sending reservation status email", err) });
}

export async function send_welcome_email(email: string, firstName: string) {
    const content = buildWelcomeEmail(await getEmailTemplate("welcome"), firstName);
    return send_generic_email({
        fromAccount: "welcome",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    }).catch((err: any) => { console.error("Error sending welcome email", err) });
}

export async function send_account_invite_email(email: string) {
    const content = buildAccountInviteEmail(await getEmailTemplate("account_invite"));
    return send_generic_email({
        fromAccount: "welcome",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    }).catch((err: any) => { console.error("Error sending account invite email", err) });
}

export async function send_forgot_id_email(email: string, firstName: string, makerspace: string) {
    const content = buildForgotIdEmail(await getEmailTemplate("forgot_id"), firstName, makerspace);
    const result = await send_generic_email({
        fromAccount: "welcome",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    });
    return result;
}

export async function send_credits_pending_email(email: string, amountCents: number, reason: string) {
    const content = buildCreditsPendingEmail(await getEmailTemplate("credits_pending"), amountCents, reason);
    return send_generic_email({
        fromAccount: "cc",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    }).catch((err: any) => { console.error("Error sending credits pending email", err) });
}

export async function send_hold_placed_email(email: string, desc: string) {
    const content = buildHoldPlacedEmail(await getEmailTemplate("hold_placed"), desc);
    send_generic_email({
        fromAccount: "holds",
        to: [email],
        subject: content.subject,
        textContent: content.text,
        htmlContent: content.html,
    })
}