import { createContext, ReactNode, useContext, useState } from "react";
import { SiteBranding } from "../types/site_settings/SiteBranding";

interface BrandingContextValue {
  branding: SiteBranding;
  setBranding: (branding: SiteBranding) => void;
}

const brandingContext = createContext<BrandingContextValue | undefined>(undefined);

// Plain (non-hook) access for helpers like makeCDNLink that can't use context
let currentPlaceholder = "";

export function getPlaceholderImage(): string {
  return currentPlaceholder !== "" ? currentPlaceholder : import.meta.env.BASE_URL + "/placeholder.svg";
}

export function siteBaseUrl(siteDomain: string): string {
  if (siteDomain !== "") {
    return /^https?:\/\//.test(siteDomain) ? siteDomain.replace(/\/+$/, "") : `https://${siteDomain}`;
  }
  return typeof window === "undefined" ? "" : window.location.origin;
}

export interface NavLinkDefinition {
  label: string;
  url: string;
  external: boolean;
}

// Parses "Label | URL" lines. Only http(s) and site-relative URLs are accepted.
export function parseNavLinks(navLinks: string): NavLinkDefinition[] {
  const links: NavLinkDefinition[] = [];
  for (const line of navLinks.split(/\r?\n|\\n/)) {
    const separator = line.indexOf("|");
    if (separator === -1) { continue; }
    const label = line.slice(0, separator).trim();
    const url = line.slice(separator + 1).trim();
    const external = /^https?:\/\//i.test(url);
    if (label === "" || !(external || (url.startsWith("/") && !url.startsWith("//")))) { continue; }
    links.push({ label, url, external });
  }
  return links;
}

export function BrandingProvider(props: { initialBranding: SiteBranding, children: ReactNode }) {
  const [branding, setBranding] = useState(props.initialBranding);

  currentPlaceholder = branding.placeholderImageUrl;

  return (
    <brandingContext.Provider value={{ branding, setBranding }}>
      {props.children}
    </brandingContext.Provider>
  );
}

function useBrandingContext() {
  const context = useContext(brandingContext);

  if (context === undefined) {
    throw new Error("useBranding must be used within a BrandingProvider");
  }

  return context;
}

export function useBranding(): SiteBranding {
  return useBrandingContext().branding;
}

export function useSetBranding() {
  return useBrandingContext().setBranding;
}
