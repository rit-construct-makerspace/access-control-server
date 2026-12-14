import { knex } from "../../knex/index.js";
import { EMAIL_TEMPLATES, EmailTemplateDefinition, getTemplateDefinition } from "../../../integrations/email/emailTemplateDefaults.js";
import { findUnknownVariables } from "../../../integrations/email/emailTemplateEngine.js";

export interface EmailTemplate {
  key: string;
  name: string;
  description: string;
  variables: { name: string, description: string, example: string }[];
  subject: string;
  body: string;
  defaultSubject: string;
  defaultBody: string;
  customized: boolean;
}

function merge(def: EmailTemplateDefinition, row?: { subject: string, body: string }): EmailTemplate {
  return {
    key: def.key,
    name: def.name,
    description: def.description,
    variables: def.variables,
    subject: row?.subject ?? def.defaultSubject,
    body: row?.body ?? def.defaultBody,
    defaultSubject: def.defaultSubject,
    defaultBody: def.defaultBody,
    customized: row !== undefined,
  };
}

export async function getEmailTemplates(): Promise<EmailTemplate[]> {
  const rows = await knex("EmailTemplates").select();
  return EMAIL_TEMPLATES.map((def) => merge(def, rows.find((r) => r.key === def.key)));
}

export async function getEmailTemplate(key: string): Promise<EmailTemplate> {
  const def = getTemplateDefinition(key);
  if (!def) throw new Error(`Unknown email template: ${key}`);
  const row = await knex("EmailTemplates").where({ key }).first();
  return merge(def, row);
}

export function validateEmailTemplate(key: string, subject: string, body: string) {
  const def = getTemplateDefinition(key);
  if (!def) throw new Error(`Unknown email template: ${key}`);
  if (subject.trim() === "") throw new Error("Subject cannot be empty");
  if (body.trim() === "") throw new Error("Body cannot be empty");
  const unknown = findUnknownVariables(`${subject}\n${body}`, def.variables.map((v) => v.name));
  if (unknown.length > 0) {
    throw new Error(`Unknown variable(s) for this template: ${unknown.map((v) => `{{${v}}}`).join(", ")}`);
  }
  return def;
}

export async function updateEmailTemplate(key: string, subject: string, body: string): Promise<EmailTemplate> {
  validateEmailTemplate(key, subject, body);
  await knex("EmailTemplates")
    .insert({ key, subject, body })
    .onConflict("key")
    .merge();
  return await getEmailTemplate(key);
}

export async function resetEmailTemplate(key: string): Promise<EmailTemplate> {
  if (!getTemplateDefinition(key)) throw new Error(`Unknown email template: ${key}`);
  await knex("EmailTemplates").where({ key }).delete();
  return await getEmailTemplate(key);
}
