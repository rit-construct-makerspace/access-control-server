import { gql } from "graphql-tag";


export const OrganizationTypeDefs = gql`
  type Organization {
    id: ID!
    email: String!
    displayname: String
    notes: String!
    accountID: ID!
    account: CurrencyAccount!
  }

  extend type Query {
    searchOrganizationsLimit(searchText: String): [Organization]
    getOrganizationByID(id: ID!): Organization
  }

  extend type Mutation {
    createOrganization(email: String!, displayname: String, notes: String): Organization
        editOrganization(orgID: ID!, email: String!, notes: String!): Organization
    deleteOrganization(orgID: ID!): Boolean
  }
`;