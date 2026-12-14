import { gql } from "graphql-tag";

export const SignupFormTypeDefs = gql`
  extend type Query {
    "Blocks (markdown, images, questions) of the sign-up form, as JSON"
    getSignupForm: JSON!
  }

  extend type Mutation {
    updateSignupForm(blocks: JSON!): JSON!
    resetSignupForm: JSON!
  }
`;
