export interface SiteBranding {
  welcomeMessage: string;
  footerTagline: string;
  footerImageUrl: string;
  contactEmail: string;
  cookieStatement: string;
  cookieStatementUrl: string;
  slackUrl: string;
  helpUrl: string;
  docsUrl: string;
  policiesUrl: string;
  siteDomain: string;
  placeholderImageUrl: string;
}

export type SiteBrandingKey = keyof SiteBranding;
