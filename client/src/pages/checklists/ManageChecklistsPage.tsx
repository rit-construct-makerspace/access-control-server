import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useParams } from "react-router-dom";
import {
  Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Stack,
  Switch, Tab, Tabs, TextField, Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreateIcon from "@mui/icons-material/Create";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SaveIcon from "@mui/icons-material/Save";
import { toast } from "react-toastify";
import RequestWrapper from "../../common/RequestWrapper";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import {
  ChecklistRun, ChecklistTemplate, ChecklistTemplateInput, ChecklistTrigger, DELETE_CHECKLIST_TEMPLATE, formatChecklistTime,
  GET_CHECKLIST_HISTORY, GET_CHECKLIST_TEMPLATES, SAVE_CHECKLIST_TEMPLATE, TRIGGER_LABELS, userName,
} from "../../queries/checklistQueries";

const EMPTY: ChecklistTemplateInput = {
  name: "", trigger: "ON_OPENING", everyDays: 1, startDate: "", active: true, tasks: [{ description: "" }],
};

function describeSchedule(t: ChecklistTemplate) {
  const cadence = t.everyDays === 1 ? "Every day" : `Every ${t.everyDays} days`;
  return `${cadence} · ${TRIGGER_LABELS[t.trigger].toLowerCase()} · ${t.tasks.length} task${t.tasks.length === 1 ? "" : "s"}`;
}

function TemplatesTab({ makerspaceID }: { makerspaceID: number }) {
  const refetchQueries = [{ query: GET_CHECKLIST_TEMPLATES, variables: { makerspaceID } }];
  const result = useQuery<{ checklistTemplates: ChecklistTemplate[] }>(GET_CHECKLIST_TEMPLATES, { variables: { makerspaceID } });
  const [save, saveMutation] = useMutation(SAVE_CHECKLIST_TEMPLATE, { refetchQueries });
  const [remove] = useMutation(DELETE_CHECKLIST_TEMPLATE, { refetchQueries });

  const [editingId, setEditingId] = useState<number | null | undefined>(undefined); // null = new
  const [draft, setDraft] = useState<ChecklistTemplateInput>(EMPTY);

  function openEditor(template?: ChecklistTemplate) {
    setEditingId(template ? template.id : null);
    setDraft(template
      ? {
        name: template.name, trigger: template.trigger, everyDays: template.everyDays, startDate: template.startDate,
        active: template.active, tasks: template.tasks.map((t) => ({ id: t.id, description: t.description })),
      }
      : EMPTY);
  }

  function setTask(index: number, description: string) {
    setDraft({ ...draft, tasks: draft.tasks.map((t, i) => (i === index ? { ...t, description } : t)) });
  }

  async function handleSave() {
    if (!draft.name.trim()) return toast.error("Give the checklist a name");
    if (!Number.isInteger(draft.everyDays) || draft.everyDays < 1) return toast.error("Repeat interval must be at least 1 day");
    if (draft.tasks.every((t) => !t.description.trim())) return toast.error("Add at least one task");
    try {
      await save({ variables: { makerspaceID, id: editingId ?? undefined, input: draft } });
      setEditingId(undefined);
    } catch (e) {
      toast.error(`Failed to save checklist: ${e}`);
    }
  }

  async function handleDelete(template: ChecklistTemplate) {
    if (!window.confirm(`Delete "${template.name}"? Past completed lists are kept.`)) return;
    try {
      await remove({ variables: { makerspaceID, id: template.id } });
    } catch (e) {
      toast.error(`Failed to delete checklist: ${e}`);
    }
  }

  const templates = result.data?.checklistTemplates ?? [];

  return (
    <RequestWrapper loading={result.loading} error={result.error}>
      <Stack spacing={2}>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openEditor()} sx={{ alignSelf: "flex-start" }}>
          New to-do list
        </Button>
        {templates.length === 0 ? <Typography color="text.secondary">No to-do lists yet.</Typography> : null}
        {templates.map((template) => (
          <Card key={template.id} sx={{ padding: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconButton onClick={() => openEditor(template)}><CreateIcon /></IconButton>
              <Stack flexGrow={1}>
                <Typography fontWeight={500}>{template.name}</Typography>
                <Typography variant="caption" color="text.secondary">{describeSchedule(template)}</Typography>
              </Stack>
              {template.active ? null : <Chip size="small" label="Paused" />}
              <IconButton color="error" onClick={() => handleDelete(template)}><DeleteOutlineIcon /></IconButton>
            </Stack>
          </Card>
        ))}
      </Stack>

      <Dialog open={editingId !== undefined} onClose={() => setEditingId(undefined)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId === null ? "New to-do list" : "Edit to-do list"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} paddingTop="8px">
            <TextField label="Name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Stack direction="row" spacing={2}>
              <TextField
                select
                fullWidth
                label="Appears"
                helperText="1 hour before opening or closing"
                value={draft.trigger}
                onChange={(e) => setDraft({ ...draft, trigger: e.target.value as ChecklistTrigger })}
              >
                <MenuItem value="ON_OPENING">On opening</MenuItem>
                <MenuItem value="ON_CLOSING">On closing</MenuItem>
              </TextField>
              <TextField
                fullWidth
                label="Repeat every (days)"
                type="number"
                slotProps={{ htmlInput: { min: 1 } }}
                value={draft.everyDays}
                onChange={(e) => setDraft({ ...draft, everyDays: Number(e.target.value) })}
              />
            </Stack>
            <TextField
              label="Starting on"
              type="date"
              helperText="Leave blank to start today. Used to count the repeat interval."
              value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <FormControlLabel
              control={<Switch checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />}
              label="Active"
            />
            <Typography variant="subtitle2">Tasks</Typography>
            {draft.tasks.map((task, i) => (
              <Stack key={i} direction="row" spacing={1}>
                <TextField fullWidth size="small" placeholder="Task" value={task.description} onChange={(e) => setTask(i, e.target.value)} />
                <IconButton onClick={() => setDraft({ ...draft, tasks: draft.tasks.filter((_, j) => j !== i) })}>
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
            ))}
            <Button startIcon={<AddIcon />} onClick={() => setDraft({ ...draft, tasks: [...draft.tasks, { description: "" }] })} sx={{ alignSelf: "flex-start" }}>
              Add task
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingId(undefined)}>Cancel</Button>
          <Button variant="contained" color="success" startIcon={<SaveIcon />} loading={saveMutation.loading} onClick={handleSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </RequestWrapper>
  );
}

const PAGE_SIZE = 20;

function HistoryTab({ makerspaceID }: { makerspaceID: number }) {
  const [page, setPage] = useState(0);
  const result = useQuery<{ checklistRunHistory: ChecklistRun[] }>(GET_CHECKLIST_HISTORY, {
    variables: { makerspaceID, page, pageSize: PAGE_SIZE },
  });
  const runs = result.data?.checklistRunHistory ?? [];

  return (
    <RequestWrapper loading={result.loading} error={result.error}>
      <Stack spacing={2}>
        {runs.length === 0 ? <Typography color="text.secondary">No past to-do lists.</Typography> : null}
        {runs.map((run) => (
          <Card key={run.id} sx={{ padding: 1.5 }}>
            <Stack spacing={0.5}>
              <Stack direction="row" justifyContent="space-between" flexWrap="wrap">
                <Typography fontWeight={500}>{`${run.name} · ${run.scheduledFor}`}</Typography>
                <Chip
                  size="small"
                  color={run.status === "COMPLETED" ? "success" : "warning"}
                  label={run.status === "COMPLETED" ? "Completed" : "Not completed"}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {run.status === "COMPLETED"
                  ? `Finished by ${userName(run.completedBy)} · ${formatChecklistTime(run.completedAt)}`
                  : `${run.completedTaskCount} of ${run.taskCount} tasks done`}
              </Typography>
              {run.tasks.map((task) => (
                <Typography key={task.id} variant="body2" color={task.completedAt ? "text.primary" : "text.secondary"}>
                  {task.completedAt
                    ? `✓ ${task.description} — ${userName(task.completedBy)}, ${formatChecklistTime(task.completedAt)}`
                    : `✗ ${task.description}`}
                </Typography>
              ))}
            </Stack>
          </Card>
        ))}
        <Stack direction="row" spacing={1}>
          <Button disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
          <Button disabled={runs.length < PAGE_SIZE} onClick={() => setPage(page + 1)}>Older</Button>
        </Stack>
      </Stack>
    </RequestWrapper>
  );
}

export default function ManageChecklistsPage() {
  const { makerspaceID } = useParams<{ makerspaceID: string }>();
  const makeTheme = useMakeTheme();
  const [tab, setTab] = useState(0);
  const id = Number(makerspaceID);

  return (
    <Stack padding="25px" spacing={2}>
      <title>{`To-do Lists | ${makeTheme.title}`}</title>
      <Typography variant="h4">To-do Lists</Typography>
      <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
        <Tab label="Lists" />
        <Tab label="History" />
      </Tabs>
      {tab === 0 ? <TemplatesTab makerspaceID={id} /> : <HistoryTab makerspaceID={id} />}
    </Stack>
  );
}
