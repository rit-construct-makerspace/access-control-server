import gql from "graphql-tag";

const BRANDING_FIELDS = `
  welcomeMessage
  footerTagline
  footerImageUrl
  contactEmail
  cookieStatement
  cookieStatementUrl
  slackUrl
  helpUrl
  navLinks
  policiesUrl
  siteDomain
  placeholderImageUrl
  analyticsId
`;

export const UPDATE_SITE_BRANDING = gql`
  mutation UpdateSiteBranding($branding: SiteBrandingInput!) {
    updateSiteBranding(branding: $branding) {
      ${BRANDING_FIELDS}
    }
  }
`;

export const RESET_SITE_BRANDING = gql`
  mutation ResetSiteBranding {
    resetSiteBranding {
      ${BRANDING_FIELDS}
    }
  }
`;
