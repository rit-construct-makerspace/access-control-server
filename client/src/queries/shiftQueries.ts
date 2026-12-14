import { gql } from "graphql-tag";

const SHIFT_FIELDS = `
  id
  makerspaceID
  seriesID
  title
  notes
  start
  end
  requiredTag { id name makerspaceID }
  assignments {
    id
    shiftID
    userID
    start
    end
    status
    user { id firstName lastName }
  }
  openSegments { start end }
`;

const WARNING_FIELDS = `type message hours limit windowStart windowEnd`;

export const GET_SHIFT_SETTINGS = gql`
  query ShiftSettings {
    shiftSettings { maxConsecutiveHours maxWeeklyHours slotMinutes timeZone }
  }
`;

export const GET_SHIFTS = gql`
  query Shifts($makerspaceID: Int!, $start: DateTime!, $end: DateTime!, $mineOnly: Boolean) {
    shifts(makerspaceID: $makerspaceID, start: $start, end: $end, mineOnly: $mineOnly) { ${SHIFT_FIELDS} }
  }
`;

export const GET_SHIFT_WARNINGS = gql`
  query ShiftWarnings($makerspaceID: Int!, $start: DateTime!, $end: DateTime!, $userID: Int) {
    shiftWarnings(makerspaceID: $makerspaceID, start: $start, end: $end, userID: $userID) { ${WARNING_FIELDS} }
  }
`;

export const GET_SHIFT_TAGS = gql`
  query ShiftTags($makerspaceID: Int!) {
    shiftTags(makerspaceID: $makerspaceID) { id makerspaceID name }
  }
`;

export const GET_USER_SHIFT_TAGS = gql`
  query UserShiftTags($userID: Int!, $makerspaceID: Int!) {
    userShiftTags(userID: $userID, makerspaceID: $makerspaceID) { id makerspaceID name }
  }
`;

export const GET_SHIFT_STAFF = gql`
  query ShiftStaff($makerspaceID: Int!) {
    shiftStaff(makerspaceID: $makerspaceID) { id firstName lastName }
  }
`;

export const CREATE_SHIFT = gql`
  mutation CreateShift($input: CreateShiftInput!) {
    createShift(input: $input) { id }
  }
`;

export const UPDATE_SHIFT = gql`
  mutation UpdateShift($id: Int!, $input: UpdateShiftInput!) {
    updateShift(id: $id, input: $input) { id }
  }
`;

export const DELETE_SHIFT = gql`
  mutation DeleteShift($id: Int!, $scope: ShiftDeleteScope) {
    deleteShift(id: $id, scope: $scope)
  }
`;

export const ASSIGN_SHIFT = gql`
  mutation AssignShift($shiftID: Int!, $userID: Int!, $start: DateTime, $end: DateTime) {
    assignShift(shiftID: $shiftID, userID: $userID, start: $start, end: $end) {
      assignment { id }
      warnings { ${WARNING_FIELDS} }
    }
  }
`;

export const RELEASE_SHIFT = gql`
  mutation ReleaseShift($shiftID: Int!, $start: DateTime, $end: DateTime) {
    releaseShift(shiftID: $shiftID, start: $start, end: $end) { id }
  }
`;

export const CLAIM_SHIFT = gql`
  mutation ClaimShift($shiftID: Int!, $start: DateTime, $end: DateTime) {
    claimShift(shiftID: $shiftID, start: $start, end: $end) {
      assignment { id }
      warnings { ${WARNING_FIELDS} }
    }
  }
`;

export const ACCEPT_SHIFT_ASSIGNMENT = gql`
  mutation AcceptShiftAssignment($id: Int!) {
    acceptShiftAssignment(id: $id) { id status }
  }
`;

export const REJECT_SHIFT_ASSIGNMENT = gql`
  mutation RejectShiftAssignment($id: Int!) {
    rejectShiftAssignment(id: $id) { id }
  }
`;

export const CREATE_SHIFT_TAG = gql`
  mutation CreateShiftTag($makerspaceID: Int!, $name: String!) {
    createShiftTag(makerspaceID: $makerspaceID, name: $name) { id name }
  }
`;

export const DELETE_SHIFT_TAG = gql`
  mutation DeleteShiftTag($id: Int!) {
    deleteShiftTag(id: $id)
  }
`;

export const GET_MY_SHIFT_CALENDAR_TOKEN = gql`
  query MyShiftCalendarToken {
    myShiftCalendarToken
  }
`;

export const REGENERATE_SHIFT_CALENDAR_TOKEN = gql`
  mutation RegenerateShiftCalendarToken {
    regenerateShiftCalendarToken
  }
`;

export const REVOKE_SHIFT_CALENDAR_TOKEN = gql`
  mutation RevokeShiftCalendarToken {
    revokeShiftCalendarToken
  }
`;

export const SET_USER_SHIFT_TAGS = gql`
  mutation SetUserShiftTags($userID: Int!, $makerspaceID: Int!, $tagIDs: [Int!]!) {
    setUserShiftTags(userID: $userID, makerspaceID: $makerspaceID, tagIDs: $tagIDs) { id name }
  }
`;
