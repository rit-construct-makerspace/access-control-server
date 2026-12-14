import { gql } from "graphql-tag";

export const CurrencyAccountsTypeDefs = gql`
    type CurrencyAccount {
        id: ID!
        balance: Int!
        owner: CurrencyAccountOwner!
    }

    type CurrencyAccountOwner {
        displayName: String!
        username: String!
        userID: ID
        orgID: ID
    }

    extend type Query {
        currencyAccount(accountID: ID!): CurrencyAccount
        currencyAccountsLimit(searchText: String): [CurrencyAccount]
    }

    type BulkCreditRecipient {
        email: String!
        amountCents: Int!
        reasons: [String!]!
        "True when no account exists yet for this email, so one will be created unclaimed"
        newAccount: Boolean!
    }

    type BulkCreditResult {
        valid: Boolean!
        "Every problem found. Nothing is credited unless this is empty"
        errors: [String!]!
        recipients: [BulkCreditRecipient!]!
        applied: Boolean!
    }

    extend type Mutation {
        adjustAccountBalanceCents(accountID: ID!, amount: Int!, description: String!): Boolean

        """
        Credit many users from CSV lines of "email, amount, reason". All or nothing: any invalid line
        rejects the entire upload. With dryRun true only validates and previews.
        """
        bulkCredit(csv: String!, dryRun: Boolean!): BulkCreditResult!
    }
`;