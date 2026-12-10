// Institution-specific text, links and images shown across the site.
// Defaults come from SITE_* environment variables and can be overridden by an admin in the database.
export interface SiteBranding {
  welcomeMessage: string; // Heading on the home page
  footerTagline: string; // Large text in the footer
  footerImageUrl: string; // Optional image next to the footer tagline
  contactEmail: string; // Shown in the footer and on "email us" prompts
  cookieStatement: string; // Footer cookie notice text, empty hides the notice
  cookieStatementUrl: string; // Link attached to the cookie notice
  slackUrl: string; // Footer Slack button, empty hides it
  helpUrl: string; // Footer/help page link, empty hides it
  navLinks: string; // Extra top navigation links, one "Label | URL | icon_name" per line
  policiesUrl: string; // Makerspace policies link on the signup page, empty hides it
  siteDomain: string; // Public hostname, e.g. make.example.edu, used for short links and signage
  placeholderImageUrl: string; // Image used when a makerspace or item has no image
  analyticsId: string; // Google Analytics measurement ID (e.g. G-XXXXXXXXXX), empty disables analytics
}

export type SiteBrandingKey = keyof SiteBranding;

export const SITE_BRANDING_KEYS: SiteBrandingKey[] = [
  "welcomeMessage",
  "footerTagline",
  "footerImageUrl",
  "contactEmail",
  "cookieStatement",
  "cookieStatementUrl",
  "slackUrl",
  "helpUrl",
  "navLinks",
  "policiesUrl",
  "siteDomain",
  "placeholderImageUrl",
  "analyticsId"
];

// Environment variable and fallback for each setting
const ENV_DEFAULTS: Record<SiteBrandingKey, { env: string, fallback: string }> = {
  welcomeMessage: { env: "SITE_WELCOME_MESSAGE", fallback: "Welcome to the Makerspace" },
  footerTagline: { env: "SITE_FOOTER_TAGLINE", fallback: "" },
  footerImageUrl: { env: "SITE_FOOTER_IMAGE_URL", fallback: "" },
  contactEmail: { env: "SITE_CONTACT_EMAIL", fallback: "" },
  cookieStatement: {
    env: "SITE_COOKIE_STATEMENT",
    fallback: "This website uses cookies to provide better user experience and functionality. You can control and configure cookies in your web browser."
  },
  cookieStatementUrl: { env: "SITE_COOKIE_STATEMENT_URL", fallback: "" },
  slackUrl: { env: "SITE_SLACK_URL", fallback: "" },
  helpUrl: { env: "SITE_HELP_URL", fallback: "" },
  navLinks: { env: "SITE_NAV_LINKS", fallback: "" },
  policiesUrl: { env: "SITE_POLICIES_URL", fallback: "" },
  siteDomain: { env: "SITE_DOMAIN", fallback: "" },
  placeholderImageUrl: { env: "SITE_PLACEHOLDER_IMAGE_URL", fallback: "" },
  analyticsId: { env: "SITE_ANALYTICS_ID", fallback: "" }
};

export function getEnvBranding(): SiteBranding {
  const result = {} as SiteBranding;
  for (const key of SITE_BRANDING_KEYS) {
    const { env, fallback } = ENV_DEFAULTS[key];
    result[key] = process.env[env] ?? fallback;
  }
  return result;
}
