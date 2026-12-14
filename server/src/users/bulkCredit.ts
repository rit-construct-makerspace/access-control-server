/**
 * bulkCredit.ts
 * Parsing and validation of the bulk credit CSV (email, amount, reason). Pure so it can be tested
 * without a database. Any invalid line makes the whole upload invalid.
 */

export interface BulkCreditRow {
  line: number;
  email: string;
  cents: number;
  reason: string;
}

export interface BulkCreditParseResult {
  rows: BulkCreditRow[];
  errors: string[];
}

export const MAX_BULK_CREDIT_ROWS = 2000;

const EMAIL_REGEX = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;
const AMOUNT_REGEX = /^\$?(\d+)(?:\.(\d{1,2}))?$/;

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/""/g, '"').trim();
  }
  return trimmed;
}

/** Splits "email, amount, reason". The reason is everything after the second comma so it may contain commas */
function splitLine(line: string): [string, string, string] | undefined {
  const first = line.indexOf(",");
  if (first === -1) return undefined;
  const second = line.indexOf(",", first + 1);
  if (second === -1) return undefined;
  return [line.slice(0, first), line.slice(first + 1, second), line.slice(second + 1)];
}

export function parseBulkCreditCsv(csv: string): BulkCreditParseResult {
  const rows: BulkCreditRow[] = [];
  const errors: string[] = [];
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);

  let sawHeaderCandidate = false;
  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    if (rawLine.trim() === "") return;

    const parts = splitLine(rawLine);
    if (!parts) {
      errors.push(`Line ${lineNumber}: expected "email, amount, reason"`);
      return;
    }

    const email = unquote(parts[0]).toLowerCase();
    const amountText = unquote(parts[1]);
    const reason = unquote(parts[2]);

    // A header row is only allowed as the first non-empty line
    if (!sawHeaderCandidate) {
      sawHeaderCandidate = true;
      if (["email", "username"].includes(email) && !AMOUNT_REGEX.test(amountText)) return;
    }

    if (!EMAIL_REGEX.test(email)) {
      errors.push(`Line ${lineNumber}: "${email}" is not a valid email address`);
      return;
    }

    const match = AMOUNT_REGEX.test(amountText) ? AMOUNT_REGEX.exec(amountText) : null;
    const cents = match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : 0;
    if (!match || cents <= 0) {
      errors.push(`Line ${lineNumber}: "${amountText}" is not a valid amount (use a positive dollar amount like 5.00)`);
      return;
    }

    if (reason === "") {
      errors.push(`Line ${lineNumber}: a reason is required`);
      return;
    }

    rows.push({ line: lineNumber, email, cents, reason });
  });

  if (rows.length === 0 && errors.length === 0) {
    errors.push("The CSV has no credit rows");
  }
  if (rows.length > MAX_BULK_CREDIT_ROWS) {
    errors.push(`Too many rows (${rows.length}); the limit is ${MAX_BULK_CREDIT_ROWS}`);
  }

  return { rows, errors };
}

export interface BulkCreditRecipient {
  email: string;
  cents: number;
  reasons: string[];
}

/** Combines rows for the same email so each person gets a single email */
export function groupBulkCreditRows(rows: BulkCreditRow[]): BulkCreditRecipient[] {
  const byEmail = new Map<string, BulkCreditRecipient>();
  for (const row of rows) {
    const existing = byEmail.get(row.email) ?? { email: row.email, cents: 0, reasons: [] };
    existing.cents += row.cents;
    if (!existing.reasons.includes(row.reason)) existing.reasons.push(row.reason);
    byEmail.set(row.email, existing);
  }
  return [...byEmail.values()];
}
