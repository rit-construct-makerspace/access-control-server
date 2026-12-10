import { ServerThemeData } from "./ServerThemeData.js";
import { SiteBranding } from "./SiteBranding.js";

export interface SiteSettings {
  themes: ServerThemeData[];
  branding: SiteBranding;
}