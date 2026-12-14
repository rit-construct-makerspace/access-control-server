import { gql } from "graphql-tag";

export const EmailTemplateTypeDefs = gql`
  type EmailTemplateVariable {
    name: String!
    description: String!
    example: String!
  }

  type EmailTemplate {
    key: String!
    name: String!
    description: String!
    variables: [EmailTemplateVariable!]!
    subject: String!
    body: String!
    defaultSubject: String!
    defaultBody: String!
    customized: Boolean!
  }

  type EmailPreview {
    subject: String!
    html: String!
  }

  extend type Query {
    getEmailTemplates: [EmailTemplate!]!
    previewEmailTemplate(key: String!, subject: String!, body: String!): EmailPreview!
  }

  extend type Mutation {
    updateEmailTemplate(key: String!, subject: String!, body: String!): EmailTemplate!
    resetEmailTemplate(key: String!): EmailTemplate!
    "Email the rendered template, with example values, to the calling admin"
    sendTestEmailTemplate(key: String!, subject: String!, body: String!): Boolean!
  }
`;
