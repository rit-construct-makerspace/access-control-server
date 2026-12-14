/**
 * homeCardsResolver.ts
 * GraphQL Endpoint Implementations for home page cards
 */

import { ApolloContext } from "../../context.js";
import {
  createHomeCard,
  deleteHomeCard,
  getHomeCardByID,
  getHomeCards,
  HomeCardInput,
  updateHomeCard,
} from "../../database/repositories/HomeCards/HomeCardsRepository.js";

const HomeCardsResolver = {
  Query: {
    getHomeCards: async () => await getHomeCards(),

    getHomeCard: async (_parent: any, args: { id: number }, { isAdmin }: ApolloContext) =>
      isAdmin(async () => await getHomeCardByID(args.id)),
  },

  Mutation: {
    createHomeCard: async (_parent: any, args: { input: HomeCardInput }, { isAdmin }: ApolloContext) =>
      isAdmin(async () => await createHomeCard(args.input)),

    updateHomeCard: async (_parent: any, args: { id: number; input: HomeCardInput }, { isAdmin }: ApolloContext) =>
      isAdmin(async () => await updateHomeCard(args.id, args.input)),

    deleteHomeCard: async (_parent: any, args: { id: number }, { isAdmin }: ApolloContext) =>
      isAdmin(async () => await deleteHomeCard(args.id)),
  },
};

export default HomeCardsResolver;
