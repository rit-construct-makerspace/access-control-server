import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import * as EmailTemplatesRepo from "../../database/repositories/SiteSettings/EmailTemplatesRepository.js";
import { exampleValues } from "../../integrations/email/emailTemplateDefaults.js";
import { send_generic_email } from "../../integrations/email/email.js";
import { getUserEmail } from "../../users/userEmail.js";
import { renderEmailTemplate } from "../../integrations/email/emailTemplateEngine.js";

function wrapErrors<T>(fn: () => Promise<T> | T): Promise<T> {
  return Promise.resolve().then(fn).catch((e) => {
    throw new GraphQLError(e instanceof Error ? e.message : "Invalid email template");
  });
}

// Email templates affect mail sent to every user, so everything here is admin only
const EmailTemplateResolver = {
  Query: {
    getEmailTemplates: async (_parent: any, _args: any, { isAdmin }: ApolloContext) =>
      isAdmin(async (_user) => EmailTemplatesRepo.getEmailTemplates()),

    previewEmailTemplate: async (
      _parent: any,
      args: { key: string, subject: string, body: string },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => wrapErrors(() => {
      const def = EmailTemplatesRepo.validateEmailTemplate(args.key, args.subject, args.body);
      const rendered = renderEmailTemplate(args, exampleValues(def));
      return { subject: rendered.subject, html: rendered.html };
    }))
  },

  Mutation: {
    sendTestEmailTemplate: async (
      _parent: any,
      args: { key: string, subject: string, body: string },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (user) => {
      const def = await wrapErrors(() => EmailTemplatesRepo.validateEmailTemplate(args.key, args.subject, args.body));
      const rendered = await wrapErrors(() => renderEmailTemplate(args, exampleValues(def)));
      let result;
      try {
        result = await send_generic_email({
          fromAccount: "test",
          to: [getUserEmail(user)],
          subject: `[TEST] ${rendered.subject}`,
          htmlContent: rendered.html,
          textContent: rendered.text,
        });
      } catch (e: any) {
        console.error("Failed to send test email:", e);
        const status = e?.status ? ` (HTTP ${e.status})` : "";
        throw new GraphQLError(
          `Mailgun rejected the test email${status}: ${e?.details ?? e?.message ?? "unknown error"}. ` +
          "Check MAILGUN_API_KEY and MAIL_DOMAIN on the server."
        );
      }
      if (result.status !== 200) {
        throw new GraphQLError("The test email could not be sent (email sending is disabled in development environments)");
      }
      return true;
    }),
    updateEmailTemplate: async (
      _parent: any,
      args: { key: string, subject: string, body: string },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => wrapErrors(() => EmailTemplatesRepo.updateEmailTemplate(args.key, args.subject, args.body))),

    resetEmailTemplate: async (
      _parent: any,
      args: { key: string },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => wrapErrors(() => EmailTemplatesRepo.resetEmailTemplate(args.key)))
  }
};

export default EmailTemplateResolver;
