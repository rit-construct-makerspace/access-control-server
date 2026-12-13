/**
 * usersSchema.ts
 * GraphQL declarations for Users
 */

import { gql } from "graphql-tag";
import { UserRow } from "../../database/knex/tables.js";

export interface PassedModule {
  moduleID: number;
  moduleName: string;
  passedDate: Date;
  makerspaceID: number;
}

export interface User extends UserRow {
  passedModules?: PassedModule[];
}

export const UsersTypeDefs = gql`
  type PassedModule {
    moduleID: ID!
    moduleName: String!
    passedDate: DateTime!
    makerspaceID: ID
  }

  type User {
    id: ID!
    firstName: String!
    lastName: String!
    pronouns: String
    "Id of the uploaded profile picture (served from /api/uploads/:id). Null means use initials."
    profilePicture: String
    "Name the user prefers to be shown by; falls back to firstName when empty"
    preferredName: String
    isStudent: Boolean!
    registrationDate: DateTime!
    admin: Boolean!
    holds: [Hold]
    passedModules: [PassedModule]
    accessChecks: [AccessCheck]
    expectedGraduation: String
    college: String
    "Answers to the sign-up form, keyed by form block id"
    signupAnswers: JSON
    cardTagID: String
    room: Room
    roomMonitoring: Room
    notes: String
    activeHold: Boolean
    trainingHolds: [TrainingHold]
    manager: [Int]
    staff: [Int]
    trainer: [Int]
    restrictions: [Restriction]
    currencyAccount: CurrencyAccount!

    """
    The unique login name (ie. abc1234 or a full email, depending on the
    sign-in provider). Not sensitive info. Stored plainly.
    Not to be confused with the universityID or the email.
    """
    username: String!

    """
    The user's contact email. Only returned to the user themself and staff, null for everyone else.
    """
    email: String

    """
    Has the user completed the signup form?
    """
    setupComplete: Boolean

    """
    Is the user's account suspended/archived?
    """
    archived: Boolean!
    forceArchive: Boolean
    "False for accounts created ahead of time that the person hasn't logged in to yet"
    claimed: Boolean!
  }

  input StudentUserInput {
    username: String!
    firstName: String!
    lastName: String!
    expectedGraduation: String!
    college: String!
    major: String!
  }

  input FacultyUserInput {
    firstName: String!
    lastName: String!
  }

  type Count {
    count: Int
  }

  extend type Query {
    users(searchText: String): [User]
    usersLimit(searchText: String): [User]
    user(id: ID!): User
    currentUser: User
    isUserWelcomed(userID: ID!, roomID: ID!): Boolean
    numUsers: Count
    userByUsernameorUID(value: String): User
    "Whether admins may permanently delete users (testing only, set by ALLOW_USER_DELETION)"
    userDeletionEnabled: Boolean!
  }

  extend type Mutation {
    createUser(
      firstName: String
      lastName: String
      username: String
    ): User

    updateStudentProfile(
      userID: ID!
      pronouns: String
      college: String
      expectedGraduation: String
    ): User

    "Finish setup from the sign-up form; answers are keyed by form block id"
    submitSignupForm(userID: ID!, answers: JSON!): User

    archiveUser(userID: ID!): User

    "Admin only, testing only: permanently delete another user and all their records"
    deleteUser(userID: ID!): Boolean!

    "Staff (or the user themself): set the profile picture to an uploaded image id, or null to remove it"
    setUserPreferredName(userID: ID!, preferredName: String): User
    setUserProfilePicture(userID: ID!, fileID: String): User

    setCardTagID(
      userID: ID!
      cardTagID: String
    ): User

    setNotes(
      userID: ID!
      notes: String!
    ): User

    setUserAdmin(userID: ID!, admin: Boolean): Boolean

    makeUserManager(userID: ID!, makerspaceID: ID!): [Int]
    makeUserStaff(userID: ID!, makerspaceID: ID!): [Int]
    makeUserTrainer(userID: ID!, equipmentID: ID!): [Int]

    revokeUserManager(userID: ID!, makerspaceID: ID!): [Int]
    revokeUserStaff(userID: ID!, makerspaceID: ID!): [Int]
    revokeUserTrainer(userID: ID!, equipmentID: ID!): [Int]

    forceArchiveUser(userID: ID!, force: Boolean): User

    "Email the user a reminder that they forgot their ID card"
    sendForgotIdEmail(userID: ID!, makerspaceID: ID!): Boolean

    """
    Create an unclaimed account for an email and send them an invite to finish setting it up.
    Fails if an account for that email already exists.
    """
    createUnclaimedUser(email: String!): User
  }
`;
