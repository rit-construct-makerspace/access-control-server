import { gql } from "graphql-tag";

export interface OnShiftStaff {
  userID: number;
  firstName: string;
  lastInitial: string;
  pronouns: string | null;
  profilePicture: string | null;
  tags: string[];
}

export const GET_ON_SHIFT_NOW = gql`
  query OnShiftNow($makerspaceID: Int!) {
    onShiftNow(makerspaceID: $makerspaceID) {
      userID
      firstName
      lastInitial
      pronouns
      profilePicture
      tags
    }
  }
`;

export interface ShiftOverviewEntry {
  assignmentID: number;
  makerspaceID: number;
  makerspaceName: string;
  shiftTitle: string;
  start: string;
  end: string;
  status: "pending" | "accepted";
  user: { id: string, firstName: string, lastName: string, preferredName: string | null, pronouns: string | null, profilePicture: string | null };
}

export interface OpenShiftEntry {
  shiftID: number;
  makerspaceID: number;
  makerspaceName: string;
  title: string;
  requiredTag: { id: number, name: string } | null;
  start: string;
  end: string;
  uncoveredNow: boolean;
}

export interface ShiftOverview {
  now: string;
  current: ShiftOverviewEntry[];
  upcoming: ShiftOverviewEntry[];
  openShifts: OpenShiftEntry[];
}

const ENTRY_FIELDS = `
  assignmentID
  makerspaceID
  makerspaceName
  shiftTitle
  start
  end
  status
  user {
    id
    firstName
    lastName
    preferredName
    pronouns
    profilePicture
  }
`;

export const GET_SHIFT_OVERVIEW = gql`
  query ShiftOverview($makerspaceID: Int, $lookaheadMinutes: Int) {
    shiftOverview(makerspaceID: $makerspaceID, lookaheadMinutes: $lookaheadMinutes) {
      now
      current { ${ENTRY_FIELDS} }
      upcoming { ${ENTRY_FIELDS} }
      openShifts {
        shiftID
        makerspaceID
        makerspaceName
        title
        requiredTag { id name }
        start
        end
        uncoveredNow
      }
    }
  }
`;
