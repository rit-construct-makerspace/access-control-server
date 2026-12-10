import { gql } from "graphql-tag";

export const SiteBrandingTypeDefs = gql`
  type SiteBranding {
    welcomeMessage: String!
    footerTagline: String!
    footerImageUrl: String!
    contactEmail: String!
    cookieStatement: String!
    cookieStatementUrl: String!
    slackUrl: String!
    helpUrl: String!
    navLinks: String!
    policiesUrl: String!
    siteDomain: String!
    placeholderImageUrl: String!
    analyticsId: String!
  }

  input SiteBrandingInput {
    welcomeMessage: String
    footerTagline: String
    footerImageUrl: String
    contactEmail: String
    cookieStatement: String
    cookieStatementUrl: String
    slackUrl: String
    helpUrl: String
    navLinks: String
    policiesUrl: String
    siteDomain: String
    placeholderImageUrl: String
    analyticsId: String
  }

  extend type Query {
    getSiteBranding: SiteBranding!
  }

  extend type Mutation {
    updateSiteBranding(branding: SiteBrandingInput!): SiteBranding!
    resetSiteBranding: SiteBranding!
  }
`;
