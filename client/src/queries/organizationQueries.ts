import { gql } from "@apollo/client";

export const GET_ORG_BY_ID = gql`
  query GetOrganizationByID($id: ID!) {
    getOrganizationByID(id: $id) {
      id
      email
      notes
      displayname      
      accountID
      account {
        id
        balance
      }
    }
  }
`;

export const SEARCH_ORGS_LIMIT = gql`
  query SearchOrganizationsLimit($searchText: String!) {
    searchOrganizationsLimit(searchText: $searchText) {
      id
      email
      notes
      displayname
      accountID
      account {
        id
        balance
      }
    }
  }
`;

export const CREATE_ORG = gql`
  mutation CreateOrganization($email: String!, $displayname: String, $notes: String) {
    createOrganization(email: $email, displayname: $displayname, notes: $notes) {
      id
    }
  }
`;

export const EDIT_ORG = gql`
  mutation EditOrganization($orgID: ID!, $email: String!, $notes: String!) {
    editOrganization(orgID: $orgID, email: $email, notes: $notes) {
      id 
      notes
    }
  }
`;

export const DELETE_ORG = gql`
  mutation DeleteOrganization($orgID: ID!) {
    deleteOrganization(orgID: $orgID)
  }
`;

