import { GraphQLError } from "graphql";
import { ApolloContext } from "../../context.js";
import * as SignupFormRepo from "../../database/repositories/SiteSettings/SignupFormRepository.js";

// The form is public (new users see it before finishing setup), only editing it requires admin
const SignupFormResolver = {
  Query: {
    getSignupForm: async () => SignupFormRepo.getSignupForm()
  },

  Mutation: {
    updateSignupForm: async (
      _parent: any,
      args: { blocks: unknown },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => {
      try {
        return await SignupFormRepo.updateSignupForm(args.blocks);
      } catch (e) {
        throw new GraphQLError(e instanceof Error ? e.message : "Invalid sign-up form");
      }
    }),

    resetSignupForm: async (
      _parent: any,
      _args: any,
      { isAdmin }: ApolloContext
    ) => isAdmin(async (_user) => SignupFormRepo.resetSignupForm())
  }
};

export default SignupFormResolver;
