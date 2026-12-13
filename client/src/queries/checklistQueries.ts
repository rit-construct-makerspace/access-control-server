import { gql } from "@apollo/client";

export type ChecklistTrigger = "ON_OPENING" | "ON_CLOSING";
export type ChecklistRunStatus = "OPEN" | "COMPLETED" | "EXPIRED";

export interface ChecklistUser {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ChecklistTemplate {
  id: number;
  makerspaceID: number;
  name: string;
  trigger: ChecklistTrigger;
  everyDays: number;
  startDate: string;
  active: boolean;
  tasks: { id: number; description: string; position: number }[];
}

export interface ChecklistRunTask {
  id: number;
  description: string;
  position: number;
  completedAt: string | null;
  completedBy: ChecklistUser | null;
}

export interface ChecklistRun {
  id: number;
  makerspaceID: number;
  name: string;
  trigger: ChecklistTrigger;
  scheduledFor: string;
  availableAt: string;
  dueAt: string | null;
  status: ChecklistRunStatus;
  completedAt: string | null;
  completedBy: ChecklistUser | null;
  taskCount: number;
  completedTaskCount: number;
  tasks: ChecklistRunTask[];
}

export interface ChecklistTemplateInput {
  name: string;
  trigger: ChecklistTrigger;
  everyDays: number;
  startDate: string;
  active: boolean;
  tasks: { id?: number; description: string }[];
}

export const TRIGGER_LABELS: Record<ChecklistTrigger, string> = {
  ON_OPENING: "On opening",
  ON_CLOSING: "On closing",
};

const USER_FIELDS = `id firstName lastName`;

const RUN_FIELDS = `
  id
  makerspaceID
  name
  trigger
  scheduledFor
  availableAt
  dueAt
  status
  completedAt
  completedBy { ${USER_FIELDS} }
  taskCount
  completedTaskCount
  tasks {
    id
    description
    position
    completedAt
    completedBy { ${USER_FIELDS} }
  }
`;

export const GET_OPEN_CHECKLIST_RUNS = gql`
  query OpenChecklistRuns {
    openChecklistRuns {
      ${RUN_FIELDS}
    }
  }
`;

export const GET_CHECKLIST_HISTORY = gql`
  query ChecklistRunHistory($makerspaceID: Int!, $page: Int!, $pageSize: Int!) {
    checklistRunHistory(makerspaceID: $makerspaceID, page: $page, pageSize: $pageSize) {
      ${RUN_FIELDS}
    }
  }
`;

export const GET_CHECKLIST_TEMPLATES = gql`
  query ChecklistTemplates($makerspaceID: Int!) {
    checklistTemplates(makerspaceID: $makerspaceID) {
      id
      makerspaceID
      name
      trigger
      everyDays
      startDate
      active
      tasks { id description position }
    }
  }
`;

export const SAVE_CHECKLIST_TEMPLATE = gql`
  mutation SaveChecklistTemplate($makerspaceID: Int!, $id: Int, $input: ChecklistTemplateInput!) {
    saveChecklistTemplate(makerspaceID: $makerspaceID, id: $id, input: $input) {
      id
    }
  }
`;

export const DELETE_CHECKLIST_TEMPLATE = gql`
  mutation DeleteChecklistTemplate($makerspaceID: Int!, $id: Int!) {
    deleteChecklistTemplate(makerspaceID: $makerspaceID, id: $id)
  }
`;

export const SET_CHECKLIST_TASK_COMPLETED = gql`
  mutation SetChecklistTaskCompleted($taskID: Int!, $completed: Boolean!) {
    setChecklistTaskCompleted(taskID: $taskID, completed: $completed) {
      id
      completedAt
      completedBy { ${USER_FIELDS} }
    }
  }
`;

export function formatChecklistTime(iso: string | null | undefined): string {
  return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
}

export function userName(user: ChecklistUser | null | undefined): string {
  return user ? `${user.firstName} ${user.lastName}` : "";
}
