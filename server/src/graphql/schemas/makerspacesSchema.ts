/**
 * makerspacesSchema.ts
 * GraphQL declarations for Makerspaces
 */

import { gql } from "graphql-tag";

export interface MakerspaceInput {
  name: string;
  subtitle: string | null;
  location: string | null;
  description: string;
  docsLink: string;
  imageUrl: string;
  hiddenStaffActions?: string | null;
}

export const MakerspacesTypeDefs = gql`
  type Makerspace {
    id: ID!
    name: String!
    subtitle: String
    location: String
    description: String
    docsLink: String
    hiddenStaffActions: String!
    rooms: [Room]
    hours: [MakerspaceHours]
    items: [InventoryItem]
    imageUrl: String
    trainingModules: [TrainingModule]
    staffTrainingModules: [TrainingModule]
    devices: [Device]
    genericDevices: [Device]
    cores: [Core]
    dispensers: [Dispenser]
  }

  input MakerspaceInput {
    name: String!
    subtitle: String
    location: String
    description: String
    docsLink: String
    imageUrl: String
    hiddenStaffActions: String
  }

  extend type Query {
    makerspaces(storefrontVisible: Boolean): [Makerspace]
    makerspaceByID(id: ID!): Makerspace
    getValidStaff(id: Int!): [User]
  }

  extend type Mutation {
    deleteMakerspace(id: ID!): Makerspace
    addMakerspace(name: String!): Makerspace
    archiveMakerspace(id: ID!): Makerspace
    reorderMakerspaces(ids: [ID!]!): [Makerspace]
    updateMakerspace(id: ID!, newMakerspace: MakerspaceInput): Makerspace
    addTrainingToMakerspace(makerspaceID: ID!, moduleID: ID!): [TrainingModule]
    removeTrainingFromMakerspace(makerspaceID: ID!, moduleID: ID!): [TrainingModule]
    addStaffTrainingToMakerspace(makerspaceID: ID!, moduleID: ID!): [TrainingModule]
    removeStaffTrainingFromMakerspace(makerspaceID: ID!, moduleID: ID!): [TrainingModule]
  }
`;