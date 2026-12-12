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
  siteDomain: string; // Public hostname, e.g. make.example.edu, used for short links and signage
  placeholderImageUrl: string; // Image used when a makerspace or item has no image
  analyticsId: string; // Google Analytics measurement ID (e.g. G-XXXXXXXXXX), empty disables analytics
    signupButtonText: string; // Home page button shown to logged-out visitors, empty hides it
    startingModuleId: string; // Training module the logged-in home page button links to, empty hides it
    trainingButtonText: string; // Text of the training button for users who haven't passed the starting module
    hiddenStaffActions: string; // Comma separated staff action keys hidden in every makerspace
  faviconUrl: string; // Browser tab icon URL, empty uses the built-in favicon
  alertEnabled: string; // "true" shows the site-wide alert bar
  alertColor: string; // Theme palette color: primary, secondary, error, warning, info or success
  alertIcon: string; // Optional Google Material Symbols name
  alertText: string; // Markdown message
  alertDismissable: string; // "true" lets users close the alert
  alertAudience: string; // "everyone" or "users" (logged-in only)
  cardsTitle: string; // Heading of the home page news/links cards section
  cardsHidden: string; // "true" hides the cards section on the home page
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
  "siteDomain",
  "placeholderImageUrl",
  "analyticsId",
  "signupButtonText",
  "startingModuleId",
  "trainingButtonText",
  "hiddenStaffActions",
  "faviconUrl",
  "alertEnabled",
  "alertColor",
  "alertIcon",
  "alertText",
  "alertDismissable",
  "alertAudience",
  "cardsTitle",
  "cardsHidden"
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
  siteDomain: { env: "SITE_DOMAIN", fallback: "" },
  placeholderImageUrl: { env: "SITE_PLACEHOLDER_IMAGE_URL", fallback: "" },
  analyticsId: { env: "SITE_ANALYTICS_ID", fallback: "" },
  signupButtonText: { env: "SITE_SIGNUP_BUTTON_TEXT", fallback: "New Maker? Click to create an account." },
  startingModuleId: { env: "SITE_STARTING_MODULE_ID", fallback: process.env.VITE_STARTING_MODULE_ID ?? "" },
  trainingButtonText: { env: "SITE_TRAINING_BUTTON_TEXT", fallback: "Click here to   learn how to access equipment" },
    hiddenStaffActions: { env: "SITE_HIDDEN_STAFF_ACTIONS", fallback: "" },
  faviconUrl: { env: "SITE_FAVICON_URL", fallback: "" },
  alertEnabled: { env: "SITE_ALERT_ENABLED", fallback: "false" },
  alertColor: { env: "SITE_ALERT_COLOR", fallback: "info" },
  alertIcon: { env: "SITE_ALERT_ICON", fallback: "" },
  alertText: { env: "SITE_ALERT_TEXT", fallback: "" },
  alertDismissable: { env: "SITE_ALERT_DISMISSABLE", fallback: "true" },
  alertAudience: { env: "SITE_ALERT_AUDIENCE",   fallback: "everyone" },
    cardsTitle: { env: "SITE_CARDS_TITLE", fallback: "News & Links" },
    cardsHidden: { env: "SITE_CARDS_HIDDEN", fallback: "false" }
};

export function getEnvBranding(): SiteBranding {
  const result = {} as SiteBranding;
  for (const key of SITE_BRANDING_KEYS) {
    const { env, fallback } = ENV_DEFAULTS[key];
    result[key] = process.env[env] ?? fallback;
  }
  return result;
}
