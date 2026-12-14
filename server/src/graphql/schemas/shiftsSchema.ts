import { gql } from "graphql-tag";

export const ShiftsTypeDefs = gql`
  enum ShiftRepeat {
    WEEKLY
  }

  enum ShiftDeleteScope {
    THIS
    THIS_AND_FOLLOWING
    ALL
  }

  enum ShiftWarningType {
    CONSECUTIVE_HOURS
    WEEKLY_HOURS
  }

  type ShiftTag {
    id: Int!
    makerspaceID: Int!
    name: String!
  }

  type TimeSegment {
    start: DateTime!
    end: DateTime!
  }

  type ShiftAssignment {
    id: Int!
    shiftID: Int!
    userID: Int!
    user: User
    start: DateTime!
    end: DateTime!
    "pending (assigned by a manager, awaiting response) or accepted"
    status: String!
  }

  type Shift {
    id: Int!
    makerspaceID: Int!
    "Present if this shift repeats; shifts sharing a seriesID were created together"
    seriesID: Int
    title: String!
    notes: String!
    start: DateTime!
    end: DateTime!
    requiredTag: ShiftTag
    assignments: [ShiftAssignment!]!
    "Parts of the shift nobody is covering, which can be claimed"
    openSegments: [TimeSegment!]!
  }

  type ShiftWarning {
    type: ShiftWarningType!
    message: String!
    hours: Float!
    limit: Float!
    windowStart: DateTime!
    windowEnd: DateTime!
  }

  type ShiftAssignmentResult {
    assignment: ShiftAssignment!
    "Workload warnings for the assigned person after this change. The change is still made."
    warnings: [ShiftWarning!]!
  }

  type ShiftSettings {
    maxConsecutiveHours: Float!
    maxWeeklyHours: Float!
    slotMinutes: Int!
    timeZone: String!
  }

  input CreateShiftInput {
    makerspaceID: Int!
    start: DateTime!
    end: DateTime!
    title: String
    notes: String
    requiredTagID: Int
    "Assign the whole shift (every repeat) to this person. Leave empty for an open, claimable shift."
    assignedUserID: Int
    repeat: ShiftRepeat
    repeatUntil: DateTime
  }

  input UpdateShiftInput {
    title: String
    notes: String
    start: DateTime
    end: DateTime
    "Pass null to remove the tag requirement"
    requiredTagID: Int
  }

  extend type Query {
    shiftSettings: ShiftSettings!
    shifts(makerspaceID: Int!, start: DateTime!, end: DateTime!, mineOnly: Boolean): [Shift!]!
    shiftTags(makerspaceID: Int!): [ShiftTag!]!
    "Staff and managers who can be scheduled in this makerspace"
    shiftStaff(makerspaceID: Int!): [User!]!
    userShiftTags(userID: Int!, makerspaceID: Int!): [ShiftTag!]!
    "Workload warnings for the given person (default: you) within the weeks touching the range. Others require manager."
    shiftWarnings(makerspaceID: Int!, start: DateTime!, end: DateTime!, userID: Int): [ShiftWarning!]!
    "Your secret calendar subscription token, or null if you have no subscription link"
    myShiftCalendarToken: String
  }

  extend type Mutation {
    "Returns every shift created (one per repeat)"
    createShift(input: CreateShiftInput!): [Shift!]!
    updateShift(id: Int!, input: UpdateShiftInput!): Shift!
    deleteShift(id: Int!, scope: ShiftDeleteScope): Int!

    "Manager: assign a shift (or part of it) to someone, replacing whoever had that time"
    assignShift(shiftID: Int!, userID: Int!, start: DateTime, end: DateTime): ShiftAssignmentResult!
    "Manager: make a shift (or part of it) claimable again"
    releaseShift(shiftID: Int!, start: DateTime, end: DateTime): Shift!

    "Staff: claim open time in a shift, in 30 minute increments. Omit start/end to claim all open time."
    claimShift(shiftID: Int!, start: DateTime, end: DateTime): ShiftAssignmentResult!
    acceptShiftAssignment(id: Int!): ShiftAssignment!
    "Instantly gives the time back, making it claimable"
    rejectShiftAssignment(id: Int!): Shift!

    createShiftTag(makerspaceID: Int!, name: String!): ShiftTag!
    deleteShiftTag(id: Int!): Int!
    setUserShiftTags(userID: Int!, makerspaceID: Int!, tagIDs: [Int!]!): [ShiftTag!]!

    "Creates your calendar subscription token, replacing any existing one (the old link stops working)"
    regenerateShiftCalendarToken: String!
    "Stops your calendar subscription link from working"
    revokeShiftCalendarToken: Boolean!
  }
`;
