import { ApolloContext } from "../../context.js";
import { CurrencyAccountsRow } from "../../database/knex/tables.js";
import { send_cc_balance_change_email, send_credits_pending_email } from "../../integrations/email/email.js";
import { getUserByEmail, getUserByID, createUnclaimedUser } from "../../database/repositories/Users/UserRepository.js";
import { parseBulkCreditCsv, groupBulkCreditRows } from "../../users/bulkCredit.js";
import { getUserEmail } from "../../users/userEmail.js";
import { UserRow } from "../../database/knex/tables.js";
import * as CurrencyAccountRepo from "../../database/repositories/Currency/CurrencyAccountsRepository.js"

export const CurrencyAccountResolvers = {
  CurrencyAccount: {
    owner: async (
      parent: CurrencyAccountsRow,
      _args: any,
      _context: ApolloContext
    ) => {
      return await CurrencyAccountRepo.getAccountOwner(parent.id);
    }
  },

  Query: {
    currencyAccount: async (
      _parent: any,
      args: {
        accountID: number,
      },
      { isStaff }: ApolloContext
    ) => {
      return isStaff(async () => (await CurrencyAccountRepo.getAccountByID(args.accountID)));
    },

    currencyAccountsLimit: async (
      _parent: any,
      args: {
        searchText: string
      },
      { isManager }: ApolloContext
    ) => {
      return isManager(async () => (await CurrencyAccountRepo.getAccountsLimit(args.searchText)));
    }
  },

  Mutation: {
    adjustAccountBalanceCents: async (
      _parent: any,
      args: {
        accountID: number,
        amount: number,
        description: string,
      },
      { isManager }: ApolloContext
    ) => {
      const owner = await CurrencyAccountRepo.getAccountOwner(args.accountID);
      return isManager(async (user) => {
        const result = await CurrencyAccountRepo.adjustAccountBalanceCents(args.accountID, args.amount, "make-website", `adjustment by ${user.username}: ${args.description}`);
        const ownerUser = owner?.userID ? await getUserByID(Number(owner.userID)) : undefined;
        if (ownerUser && !ownerUser.claimed) {
          // Nobody has logged in to this account yet, so tell them there are credits waiting instead
          if (args.amount > 0) send_credits_pending_email(getUserEmail(ownerUser), args.amount, args.description);
          return result;
        }
        // Sent after the adjustment so the email can report the resulting balance
        send_cc_balance_change_email(owner?.email, {
          amount: Math.abs(args.amount),
          type: args.amount > 0 ? "credit" : "charge",
          desc: args.description,
          balance: await CurrencyAccountRepo.getAccountBalanceCents(args.accountID),
        });
        return result;
      })
    },

    bulkCredit: async (
      _parent: any,
      args: { csv: string, dryRun: boolean },
      { isManager }: ApolloContext
    ) => {
      return isManager(async (user) => {
        const { rows, errors } = parseBulkCreditCsv(args.csv);
        const recipients = groupBulkCreditRows(rows);

        const existing = new Map<string, UserRow | undefined>();
        for (const r of recipients) {
          existing.set(r.email, await getUserByEmail(r.email));
        }

        const preview = recipients.map((r) => ({
          email: r.email,
          amountCents: r.cents,
          reasons: r.reasons,
          newAccount: !existing.get(r.email),
        }));

        if (errors.length > 0 || args.dryRun) {
          return { valid: errors.length === 0, errors, recipients: preview, applied: false };
        }

        for (const row of rows) {
          let target = existing.get(row.email);
          if (!target) {
            target = await createUnclaimedUser(row.email);
            existing.set(row.email, target);
          }
          await CurrencyAccountRepo.adjustAccountBalanceCents(
            target.accountID, row.cents, "make-website", `bulk credit by ${user.username}: ${row.reason}`
          );
        }

        // One email per person, sent only once every credit has been applied
        for (const r of recipients) {
          const target = existing.get(r.email)!;
          const reason = r.reasons.join("; ");
          if (target.claimed) {
            send_cc_balance_change_email(r.email, {
              amount: r.cents,
              type: "credit",
              desc: reason,
              balance: await CurrencyAccountRepo.getAccountBalanceCents(target.accountID),
            });
          } else {
            send_credits_pending_email(r.email, r.cents, reason);
          }
        }

        return { valid: true, errors: [], recipients: preview, applied: true };
      });
    },
  },
}