import { gql } from "@apollo/client";

export const REORDER_MAKERSPACES = gql`
  mutation ReorderMakerspaces($ids: [ID!]!) {
    reorderMakerspaces(ids: $ids) {
      id
    }
  }
`;

export const REORDER_ANNOUNCEMENTS = gql`
  mutation ReorderAnnouncements($ids: [ID!]!) {
    reorderAnnouncements(ids: $ids) {
      id
    }
  }
`;

export const REORDER_ROOMS = gql`
  mutation ReorderRooms($makerspaceID: ID!, $ids: [ID!]!) {
    reorderRooms(makerspaceID: $makerspaceID, ids: $ids) {
      id
    }
  }
`;

export const REORDER_ROOM_EQUIPMENT = gql`
  mutation ReorderRoomEquipment($roomID: ID!, $ids: [ID!]!) {
    reorderRoomEquipment(roomID: $roomID, ids: $ids) {
      id
    }
  }
`;
