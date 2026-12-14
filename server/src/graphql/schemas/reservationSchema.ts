import { gql } from "graphql-tag";

export const ReservationTypeDefs = gql`
  type Reservation {
    id: Int!,
    userID: Int!,
    equipmentID: Int!,
    start: String!,
    end: String!,
    description: String,
    answers: String,
    approved: Boolean!,
    equipment: Equipment!,
    user: User
  }

  input Range {
    start: String
    end: String
  }

  extend type Query {
    reservation(id: Int!): [Reservation]
    reservations(range: Range, equipmentIDs: [Int!]): [Reservation]
  }

  extend type Mutation {
    createReservation(userID: Int!, equipmentID: Int!, start: String!, end: String!, description: String, approved: Boolean, answers: String): Reservation
    setReservationApproval(id: Int!, approve: Boolean!, note: String): Reservation
    deleteReservation(id: Int!, note: String): Int
  }
`;