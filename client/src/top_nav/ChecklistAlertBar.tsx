import { Alert, Button } from "@mui/material";
import { useQuery } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "../common/CurrentUserProvider";
import { isStaff } from "../common/PrivilegeUtils";
import { ChecklistRun, GET_OPEN_CHECKLIST_RUNS } from "../queries/checklistQueries";

/** Tells staff that opening / closing checklists still have unfinished tasks */
export default function ChecklistAlertBar() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const staff = !user.visitor && isStaff(user);

  const result = useQuery<{ openChecklistRuns: ChecklistRun[] }>(GET_OPEN_CHECKLIST_RUNS, {
    skip: !staff,
    pollInterval: 60_000,
  });

  const runs = result.data?.openChecklistRuns ?? [];
  if (!staff || runs.length === 0) return null;

  const remaining = runs.reduce((sum, run) => sum + (run.taskCount - run.completedTaskCount), 0);

  return (
    <Alert
      variant="filled"
      severity="warning"
      sx={{ borderRadius: 0 }}
      action={<Button color="inherit" size="small" onClick={() => navigate("/checklists")}>View</Button>}
    >
      {`${runs.length === 1 ? "A checklist has" : `${runs.length} checklists have`} ${remaining} task${remaining === 1 ? "" : "s"} that ${remaining === 1 ? "isn't" : "aren't"} completed yet.`}
    </Alert>
  );
}
