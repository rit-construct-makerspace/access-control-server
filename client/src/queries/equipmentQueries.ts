import { gql } from "@apollo/client";

export const GET_EQUIPMENTS = gql`
  query GetEquipment {
    equipments {
      id
      name
      archived
      imageUrl
      sopUrl
      trainingModules {
        id
        name
        expires
      }
      numAvailable
      numInUse
      isLoanerTool
      byReservationOnly
      requiresInPerson
      room {
        makerspace {
          id
        }
      }
    }
  }
`;

export const GET_ALL_EQUIPMENTS = gql`
  query GetAllEquipment {
    allEquipment {
      id
      name
      archived
    }
  }
`;

export const GET_EQUIPMENT_BY_ID = gql`
  query GetEquipmentByID($id: ID!) {
    equipment(id: $id) {
      id
      name
      archived
      imageUrl
      sopUrl
      room {
        id
        name
        makerspace {
          id
          name
        }
      }
      trainingModules {
        id
        name
        archived
        expires
      }
      notes
      numAvailable
      numInUse
      isLoanerTool
      byReservationOnly
      needsWelcome
      requiresTrainerApproval
      requiresInPerson
      schedulable
      subName
      signOffUrl
      reservationForm
      reservationLeadDays
      reservationAutoApprove
    }
  }
`;

export const GET_ANY_EQUIPMENT_BY_ID = gql`
  query GetAnyEquipment($id: ID!) {
    anyEquipment(id: $id) {
      id
      name
      archived
      imageUrl
      sopUrl
      room {
        id
        name
      }
      trainingModules {
        id
        name
        expires
      }
      notes
      numAvailable
      numInUse
      isLoanerTool
      byReservationOnly
      needsWelcome
      requiresInPerson
    }
  }
`;

export const GET_CORRESPONDING_MACHINE_BY_READER_ID = gql`
  query GetCorrespondingEquipment($readerid: ID!) {
    correspondingEquipment(readerid: $readerid) {
      id
      name
      archived
      imageUrl
      sopUrl
      room {
        id
        name
      }
      trainingModules {
        id
        name
        expires
      }
      notes
      numAvailable
      numInUse
      isLoanerTool
      byReservationOnly
      needsWelcome
      requiresInPerson
    }
  }
`;



export const GET_ARCHIVED_EQUIPMENTS = gql`
  query GetArchivedEquipment {
    archivedEquipments {
      id
      name
      archived
      imageUrl
      sopUrl
      byReservationOnly
      needsWelcome
      requiresInPerson
    }
  }
`;

export const GET_ARCHIVED_EQUIPMENT_BY_ID = gql`
  query GetArchivedEquipment($id: ID!) {
    archivedEquipment(id: $id) {
      id
      name
      archived
      imageUrl
      sopUrl
      room {
        id
        name
      }
      trainingModules {
        id
        name
        expires
      }
      notes
      byReservationOnly
      needsWelcome
      requiresInPerson
      schedulable
    }
  }
`;

export const GET_RESERVABLE_EQUIPMENT_FOR_MODULE = gql`
  query GetReservableEquipment($moduleID: ID!) {
    module(id: $moduleID) {
      id
      equipment {
        id
        name
      }
    }
  }
`;

export const UPDATE_EQUIPMENT = gql`
  mutation UpdateEquipment(
    $id: ID!
    $name: String!
    $roomID: ID!
    $moduleIDs: [ID]!
    $imageUrl: String!
    $sopUrl: String!
    $notes: String!
    $byReservationOnly: Boolean
    $needsWelcome: Boolean
    $requiresTrainerApproval: Boolean
    $requiresInPerson: Boolean
    $schedulable: Boolean
    $subName: String!
    $signOffUrl: String!
  ) {
    updateEquipment(
      id: $id
      equipment: {
        name: $name,
        roomID: $roomID,
        moduleIDs: $moduleIDs,
        imageUrl: $imageUrl,
        sopUrl: $sopUrl,
        notes: $notes,
        byReservationOnly: $byReservationOnly,
        needsWelcome: $needsWelcome,
        requiresTrainerApproval: $requiresTrainerApproval,
        requiresInPerson: $requiresInPerson,
        schedulable: $schedulable,
        subName: $subName,
        signOffUrl: $signOffUrl
      }
    ) {
      id
    }
  }
`;

export const SET_EQUIPMENT_RESERVATION_FORM = gql`
  mutation SetEquipmentReservationForm($id: ID!, $blocks: String!, $leadDays: Int, $autoApprove: Boolean) {
    setEquipmentReservationForm(id: $id, blocks: $blocks, leadDays: $leadDays, autoApprove: $autoApprove) {
      id
      reservationForm
      reservationLeadDays
      reservationAutoApprove
    }
  }
`;

export const ARCHIVE_EQUIPMENT = gql`
  mutation ArchiveEquipment($id: ID!) {
    archiveEquipment(id: $id) {
      id
    }
  }
`;

export const PUBLISH_EQUIPMENT = gql`
  mutation ArchiveEquipment($id: ID!) {
    publishEquipment(id: $id) {
      id
    }
  }
`;

export const CREATE_EQUIPMENT = gql`
  mutation CreateEquipment(
    $name: String!, 
    $roomID: ID!, 
    $moduleIDs: [ID]!,
    $imageUrl: String!
    $sopUrl: String!
    $notes: String!
    $byReservationOnly: Boolean
    $needsWelcome: Boolean
    $requiresTrainerApproval: Boolean
    ) {
    addEquipment(
      equipment: { name: $name, roomID: $roomID, moduleIDs: $moduleIDs, imageUrl: $imageUrl, sopUrl: $sopUrl, notes: $notes, byReservationOnly: $byReservationOnly, needsWelcome: $needsWelcome, requiresTrainerApproval: $requiresTrainerApproval }
    ) {
      id
    }
  }
`;

export const GET_EQUIPMENT_TRAININGS_BY_ID = gql`
  query GetEquipmentTrainingsByID($id: ID!) {
    equipment(id: $id) {
      id
      name
      requiresInPerson
      trainingModules {
        id
        name
        expires
      }
      room {
        id
        name
        trainingModules {
          id
          name
          expires
        }
        makerspace {
          id
          name
          trainingModules {
            id
            name
            expires
          }
        }
      }
    }
  }
`;

export const GET_INSTANCE_BY_CONTROLLER_ID = gql`
  query GetInstanceByControllerID($controllerID: Int!) {
    getInstanceByControllerID(controllerID: $controllerID) {
      id
      name
      equipment {
        id
        name
        subName
      }
    }
  }
`;

export default GET_EQUIPMENTS;
