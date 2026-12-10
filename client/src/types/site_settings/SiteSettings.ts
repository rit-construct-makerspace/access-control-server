import { ServerThemeData } from "./MakeTheme";
import { SiteBranding } from "./SiteBranding";

export interface SiteSettings {
  themes: ServerThemeData[];
  branding: SiteBranding;
}