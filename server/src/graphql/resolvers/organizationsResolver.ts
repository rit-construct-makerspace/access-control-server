import { ApolloContext } from "../../context.js";
import { OrganizationsRow } from "../../database/knex/tables.js";
import { createUnassocaitedAuditLog } from "../../database/repositories/AuditLogs/AuditLogRepository.js";
import * as OrgRepo from "../../database/repositories/Users/OrganizationRepository.js";
import * as CurrencyAccountRepo from "../../database/repositories/Currency/CurrencyAccountsRepository.js"
import { getUsersFullName } from "../../database/repositories/Users/UserRepository.js";
import { GraphQLError } from "graphql";
import { normalizeOrganizationEmail } from "../../users/userEmail.js";

async function requireOrganizationEmail(email: string, existingOrgID?: number): Promise<string> {
  const normalized = normalizeOrganizationEmail(email);
  if (normalized === null) {
    throw new GraphQLError("Organization email must contain an @");
  }
  // Emails are matched case-insensitively, so differing only by case is a duplicate
  const existing = await OrgRepo.getOrganizationByEmail(normalized);
  if (existing && Number(existing.id) !== Number(existingOrgID)) {
    throw new GraphQLError("An organization with that email already exists");
  }
  return normalized;
}

export const OrganizationResolver = {

  Organization: {
    account: async (
      parent: OrganizationsRow,
      _agrs: any
    ) => {
      return await CurrencyAccountRepo.getAccountByID(parent.accountID);
    }
  },

  Query: {
    searchOrganizationsLimit: async (
      _parent: any,
      args: {
        searchText: string
      },
      { isStaff }: ApolloContext
    ) => {
      return isStaff(async () => {
        return await OrgRepo.searchOrganizationsLimit(args.searchText);
      })
    },
    getOrganizationByID: async (
      _parent: any,
      args: {
        id: number
      },
      { isStaff }: ApolloContext
    ) => {
      return isStaff(async () => {
        return await OrgRepo.getOrganizationByOrgID(args.id);
      })
    },
  },

  Mutation: {
    createOrganization: async (
      _parent: any,
      args: {
        email: string,
        displayname: string,
        notes: string
      },
      { isManager }: ApolloContext
    ) => {
      return await isManager(async (user) => {
        const email = await requireOrganizationEmail(args.email, args.orgID);
        const result = await OrgRepo.createOrganization(email, args.notes, args.displayname);

        createUnassocaitedAuditLog("{user} created the {organization} organization", "admin",
          { id: user.id, label: getUsersFullName(user) },
          { id: result.id, label: args.displayname }
        );

        return result;
      })
    },

    editOrganization: async (
      _parent: any,
      args: {
        orgID: number,
        email: string,
        notes: string
      },
      { isManager }: ApolloContext
    ) => {
      return isManager(async (_user) => {
        const email = await requireOrganizationEmail(args.email, args.orgID);
        const result = await OrgRepo.editOrganization(args.orgID, email, args.notes);

        return result;
      })
    },

    deleteOrganization: async (
      _parent: any,
      args: {
        orgID: number
      },
      { isManager }: ApolloContext
    ) => {
      return isManager(async (user) => {
        const org = await OrgRepo.getOrganizationByOrgID(args.orgID);
        const result = await OrgRepo.deleteOrganization(args.orgID);

        if (!result) {
          return false;
        }

        createUnassocaitedAuditLog(`{user} deleted the ${org?.displayname} organization`, "admin",
          { id: user.id, label: getUsersFullName(user) }
        )

        return result;
      })
    }
  }
};