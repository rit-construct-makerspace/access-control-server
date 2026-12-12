export interface SiteBranding {
  welcomeMessage: string;
  footerTagline: string;
  footerImageUrl: string;
  contactEmail: string;
  cookieStatement: string;
  cookieStatementUrl: string;
  slackUrl: string;
  helpUrl: string;
  navLinks: string;
  siteDomain: string;
  placeholderImageUrl: string;
  analyticsId: string;
  signupButtonText: string;
  startingModuleId: string;
  trainingButtonText: string;
  hiddenStaffActions: string;
  faviconUrl: string;
  alertEnabled: string;
  alertColor: string;
  alertIcon: string;
  alertText: string;
  alertDismissable: string;
  alertAudience: string;
  cardsTitle: string;
  cardsHidden: string;
}

export type SiteBrandingKey = keyof SiteBranding;
