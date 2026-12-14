import gql from "graphql-tag";

export const GET_SIGNUP_FORM = gql`
  query GetSignupForm {
    getSignupForm
  }
`;

export const UPDATE_SIGNUP_FORM = gql`
  mutation UpdateSignupForm($blocks: JSON!) {
    updateSignupForm(blocks: $blocks)
  }
`;

export const RESET_SIGNUP_FORM = gql`
  mutation ResetSignupForm {
    resetSignupForm
  }
`;

export const SUBMIT_SIGNUP_FORM = gql`
  mutation SubmitSignupForm($userID: ID!, $answers: JSON!) {
    submitSignupForm(userID: $userID, answers: $answers) {
      id
    }
  }
`;
