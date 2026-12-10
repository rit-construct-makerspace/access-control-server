import { knex } from "../../knex/index.js";
import { SiteBranding, SiteBrandingKey, SITE_BRANDING_KEYS, getEnvBranding } from "../../models/site_settings/SiteBranding.js";

const ROW_ID = 1;

async function getOverrides(): Promise<Partial<SiteBranding>> {
  const row = await knex("SiteBranding").where({ id: ROW_ID }).first();
  return (row?.overrides ?? {}) as Partial<SiteBranding>;
}

// Environment defaults with any admin overrides applied on top
export async function getSiteBranding(): Promise<SiteBranding> {
  const branding = getEnvBranding();
  const overrides = await getOverrides();
  for (const key of SITE_BRANDING_KEYS) {
    const value = overrides[key];
    if (typeof value === "string") {
      branding[key] = value;
    }
  }
  return branding;
}

export async function updateSiteBranding(updates: Partial<SiteBranding>): Promise<SiteBranding> {
  const overrides = await getOverrides();
  for (const key of SITE_BRANDING_KEYS as SiteBrandingKey[]) {
    const value = updates[key];
    if (typeof value === "string") {
      overrides[key] = value.trim();
    }
  }

  await knex("SiteBranding")
    .insert({ id: ROW_ID, overrides: JSON.stringify(overrides) as unknown as object })
    .onConflict("id")
    .merge();

  return await getSiteBranding();
}

export async function resetSiteBranding(): Promise<SiteBranding> {
  await knex("SiteBranding").where({ id: ROW_ID }).delete();
  return await getSiteBranding();
}
