import { Card, Checkbox, FormControlLabel, LinearProgress, Stack, Typography } from "@mui/material";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import RequestWrapper from "../../common/RequestWrapper";
import { useCurrentUser } from "../../common/CurrentUserProvider";
import { isStaff } from "../../common/PrivilegeUtils";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import NoPrivilegePage from "../NoPrivilegePage";
import {
  ChecklistRun, ChecklistRunTask, formatChecklistTime, GET_OPEN_CHECKLIST_RUNS, SET_CHECKLIST_TASK_COMPLETED,
  TRIGGER_LABELS, userName,
} from "../../queries/checklistQueries";

function TaskRow({ task, onToggle }: { task: ChecklistRunTask; onToggle: (checked: boolean) => void }) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap">
      <FormControlLabel
        control={<Checkbox checked={task.completedAt !== null} onChange={(e) => onToggle(e.target.checked)} />}
        label={<Typography sx={{ textDecoration: task.completedAt ? "line-through" : undefined }}>{task.description}</Typography>}
      />
      {task.completedAt
        ? <Typography variant="caption" color="text.secondary">
          {`${userName(task.completedBy)} · ${formatChecklistTime(task.completedAt)}`}
        </Typography>
        : null}
    </Stack>
  );
}

export default function ChecklistsPage() {
  const user = useCurrentUser();
  const makeTheme = useMakeTheme();
  const result = useQuery<{ openChecklistRuns: ChecklistRun[] }>(GET_OPEN_CHECKLIST_RUNS, { pollInterval: 30_000 });
  const [setCompleted] = useMutation(SET_CHECKLIST_TASK_COMPLETED, { refetchQueries: [{ query: GET_OPEN_CHECKLIST_RUNS }] });

  if (!isStaff(user)) return <NoPrivilegePage />;

  async function toggle(task: ChecklistRunTask, completed: boolean) {
    try {
      await setCompleted({ variables: { taskID: task.id, completed } });
    } catch (e) {
      toast.error(`Could not update task: ${e}`);
    }
  }

  const runs = result.data?.openChecklistRuns ?? [];

  return (
    <RequestWrapper loading={result.loading && !result.data} error={result.error}>
      <Stack padding="25px" spacing={2}>
        <title>{`Checklists | ${makeTheme.title}`}</title>
        <Typography variant="h4">Checklists</Typography>
        {runs.length === 0
          ? <Typography color="text.secondary">Nothing to do right now. Opening and closing checklists show up here an hour before they're needed.</Typography>
          : null}
        {runs.map((run) => (
          <Card key={run.id} sx={{ padding: 2 }}>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between" flexWrap="wrap">
                <Typography variant="h6">{run.name}</Typography>
                <Typography color="text.secondary">
                  {`${TRIGGER_LABELS[run.trigger]}${run.dueAt ? ` · ${formatChecklistTime(run.dueAt)}` : ""}`}
                </Typography>
              </Stack>
              <LinearProgress variant="determinate" value={(run.completedTaskCount / Math.max(1, run.taskCount)) * 100} />
              {run.tasks.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={(checked) => toggle(task, checked)} />
              ))}
            </Stack>
          </Card>
        ))}
      </Stack>
    </RequestWrapper>
  );
}
