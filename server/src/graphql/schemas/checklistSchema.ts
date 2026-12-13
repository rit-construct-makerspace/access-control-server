import { gql } from "graphql-tag";

export const ChecklistTypeDefs = gql`
  enum ChecklistTrigger {
    ON_OPENING
    ON_CLOSING
  }

  enum ChecklistRunStatus {
    OPEN
    COMPLETED
    EXPIRED
  }

  type ChecklistTemplateTask {
    id: Int!
    description: String!
    position: Int!
  }

  type ChecklistTemplate {
    id: Int!
    makerspaceID: Int!
    name: String!
    trigger: ChecklistTrigger!
    everyDays: Int!
    startDate: String!
    active: Boolean!
    tasks: [ChecklistTemplateTask!]!
  }

  type ChecklistRunTask {
    id: Int!
    description: String!
    position: Int!
    completedAt: String
    completedBy: User
  }

  type ChecklistRun {
    id: Int!
    templateID: Int
    makerspaceID: Int!
    name: String!
    trigger: ChecklistTrigger!
    scheduledFor: String!
    availableAt: String!
    dueAt: String
    status: ChecklistRunStatus!
    completedAt: String
    completedBy: User
    taskCount: Int!
    completedTaskCount: Int!
    tasks: [ChecklistRunTask!]!
  }

  input ChecklistTemplateTaskInput {
    id: Int
    description: String!
  }

  input ChecklistTemplateInput {
    name: String!
    trigger: ChecklistTrigger!
    everyDays: Int!
    startDate: String
    active: Boolean!
    tasks: [ChecklistTemplateTaskInput!]!
  }

  extend type Query {
    checklistTemplates(makerspaceID: Int!): [ChecklistTemplate!]!
    """Open checklists for makerspaces the current user is staff of"""
    openChecklistRuns: [ChecklistRun!]!
    checklistRunHistory(makerspaceID: Int!, page: Int!, pageSize: Int!): [ChecklistRun!]!
  }

  extend type Mutation {
    saveChecklistTemplate(makerspaceID: Int!, id: Int, input: ChecklistTemplateInput!): ChecklistTemplate!
    deleteChecklistTemplate(makerspaceID: Int!, id: Int!): Boolean
    setChecklistTaskCompleted(taskID: Int!, completed: Boolean!): ChecklistRunTask!
  }
`;
