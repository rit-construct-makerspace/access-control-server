import { ApolloContext } from "../../context.js";
import { SiteBranding } from "../../database/models/site_settings/SiteBranding.js";
import * as BrandingRepo from "../../database/repositories/SiteSettings/SiteBrandingRepository.js";

// Branding is public (it is embedded in every page), only changing it requires admin
const SiteBrandingResolver = {
  Query: {
    getSiteBranding: async () => BrandingRepo.getSiteBranding()
  },

  Mutation: {
    updateSiteBranding: async (
      _parent: any,
      args: { branding: Partial<SiteBranding> },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => (
      BrandingRepo.updateSiteBranding(args.branding)
    )),

    resetSiteBranding: async (
      _parent: any,
      _args: any,
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => (
      BrandingRepo.resetSiteBranding()
    ))
  }
};

export default SiteBrandingResolver;
