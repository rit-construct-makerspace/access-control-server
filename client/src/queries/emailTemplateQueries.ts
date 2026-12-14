import gql from "graphql-tag";

const TEMPLATE_FIELDS = `
  key
  name
  description
  variables { name description example }
  subject
  body
  defaultSubject
  defaultBody
  customized
`;

export const GET_EMAIL_TEMPLATES = gql`
  query GetEmailTemplates {
    getEmailTemplates {
      ${TEMPLATE_FIELDS}
    }
  }
`;

export const PREVIEW_EMAIL_TEMPLATE = gql`
  query PreviewEmailTemplate($key: String!, $subject: String!, $body: String!) {
    previewEmailTemplate(key: $key, subject: $subject, body: $body) {
      subject
      html
    }
  }
`;

export const UPDATE_EMAIL_TEMPLATE = gql`
  mutation UpdateEmailTemplate($key: String!, $subject: String!, $body: String!) {
    updateEmailTemplate(key: $key, subject: $subject, body: $body) {
      ${TEMPLATE_FIELDS}
    }
  }
`;

export const RESET_EMAIL_TEMPLATE = gql`
  mutation ResetEmailTemplate($key: String!) {
    resetEmailTemplate(key: $key) {
      ${TEMPLATE_FIELDS}
    }
  }
`;

export const SEND_TEST_EMAIL_TEMPLATE = gql`
  mutation SendTestEmailTemplate($key: String!, $subject: String!, $body: String!) {
    sendTestEmailTemplate(key: $key, subject: $subject, body: $body)
  }
`;
