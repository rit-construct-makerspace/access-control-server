import { gql } from "graphql-tag";

export const ShiftDisplayTypeDefs = gql`
  "A staff member currently on shift, with only what is safe to show publicly"
  type OnShiftStaff {
    userID: Int!
    firstName: String!
    pronouns: String
    "Uploaded image id (served from /api/uploads/:id). Null means show initials."
    profilePicture: String
    "First initial of the last name, for the initials fallback"
    lastInitial: String!
    tags: [String!]!
  }

  type ShiftOverviewEntry {
    assignmentID: Int!
    makerspaceID: Int!
    makerspaceName: String!
    shiftTitle: String!
    start: DateTime!
    end: DateTime!
    "pending or accepted"
    status: String!
    user: User!
  }

  "Unfilled time in a shift that is uncovered right now or starts soon"
  type OpenShiftEntry {
    shiftID: Int!
    makerspaceID: Int!
    makerspaceName: String!
    title: String!
    requiredTag: ShiftTag
    start: DateTime!
    end: DateTime!
    "True if the gap is happening right now"
    uncoveredNow: Boolean!
  }

  type ShiftOverview {
    now: DateTime!
    current: [ShiftOverviewEntry!]!
    upcoming: [ShiftOverviewEntry!]!
    openShifts: [OpenShiftEntry!]!
  }

  extend type Query {
    "Public: who is on shift right now in a makerspace"
    onShiftNow(makerspaceID: Int!): [OnShiftStaff!]!

    """
    Manager: who is on shift, who starts within the next lookaheadMinutes (default 60), and gaps in coverage
    that are open now or start within that window. Omit makerspaceID for every makerspace you manage.
    """
    shiftOverview(makerspaceID: Int, lookaheadMinutes: Int): ShiftOverview!
  }
`;
