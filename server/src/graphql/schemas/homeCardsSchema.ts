/**
 * homeCardsSchema.ts
 * GraphQL declarations for home page cards (news, blog posts, links)
 */

import { gql } from "graphql-tag";

export const HomeCardsTypeDefs = gql`
  type HomeCard {
    id: ID!
    title: String!
    description: String!
    imageUrl: String
    linkUrl: String
    date: String
  }

  input HomeCardInput {
    title: String!
    description: String!
    imageUrl: String
    linkUrl: String
    date: String
  }

  extend type Query {
    getHomeCards: [HomeCard!]!
    getHomeCard(id: ID!): HomeCard
  }

  extend type Mutation {
    createHomeCard(input: HomeCardInput!): HomeCard
    updateHomeCard(id: ID!, input: HomeCardInput!): HomeCard
    deleteHomeCard(id: ID!): Boolean
  }
`;
