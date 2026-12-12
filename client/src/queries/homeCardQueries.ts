import { gql } from "@apollo/client";

export interface HomeCard {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  linkUrl: string | null;
  date: string | null;
}

export type HomeCardInput = Omit<HomeCard, "id">;

const FIELDS = `
  id
  title
  description
  imageUrl
  linkUrl
  date
`;

export const GET_HOME_CARDS = gql`
  query GetHomeCards {
    getHomeCards {
      ${FIELDS}
    }
  }
`;

export const GET_HOME_CARD = gql`
  query GetHomeCard($id: ID!) {
    getHomeCard(id: $id) {
      ${FIELDS}
    }
  }
`;

export const CREATE_HOME_CARD = gql`
  mutation CreateHomeCard($input: HomeCardInput!) {
    createHomeCard(input: $input) {
      ${FIELDS}
    }
  }
`;

export const UPDATE_HOME_CARD = gql`
  mutation UpdateHomeCard($id: ID!, $input: HomeCardInput!) {
    updateHomeCard(id: $id, input: $input) {
      ${FIELDS}
    }
  }
`;

export const DELETE_HOME_CARD = gql`
  mutation DeleteHomeCard($id: ID!) {
    deleteHomeCard(id: $id)
  }
`;

/** Formats a stored YYYY-MM-DD date for display without timezone shifting */
export function formatCardDate(date: string | null | undefined): string {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

/** Max cards shown on the home page and display */
export const MAX_HOME_CARDS = 4;
