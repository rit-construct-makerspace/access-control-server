import { useState } from "react";
import {
  Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel,
  InputLabel, MenuItem, Select, Stack, Switch, TextField, Typography
} from "@mui/material";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { format } from "date-fns";
import {
  CREATE_SHIFT, CREATE_SHIFT_TAG, DELETE_SHIFT_TAG, GET_SHIFT_STAFF, GET_SHIFT_TAGS, UPDATE_SHIFT
} from "../../../queries/shiftQueries";
import { Shift, ShiftPerson, ShiftTag, personName } from "./shiftUtils";

const LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm";

interface ShiftFormDialogProps {
  makerspaceID: number;
  /** Existing shift to edit; omit to create */
  shift?: Shift;
  /** Initial times when creating */
  initialStart?: Date;
  initialEnd?: Date;
  onClose: () => void;
}

export default function ShiftFormDialog({ makerspaceID, shift, initialStart, initialEnd, onClose }: ShiftFormDialogProps) {
  const editing = !!shift;
  const defaultStart = shift ? new Date(shift.start) : (initialStart ?? new Date());
  const defaultEnd = shift ? new Date(shift.end) : (initialEnd ?? new Date(defaultStart.getTime() + 4 * 3600 * 1000));

  const [title, setTitle] = useState(shift?.title ?? "");
  const [notes, setNotes] = useState(shift?.notes ?? "");
  const [start, setStart] = useState(format(defaultStart, LOCAL_FORMAT));
  const [end, setEnd] = useState(format(defaultEnd, LOCAL_FORMAT));
  const [tagID, setTagID] = useState<string>(shift?.requiredTag ? String(shift.requiredTag.id) : "");
  const [assignee, setAssignee] = useState<string>("");
  const [repeat, setRepeat] = useState(false);
  const [repeatUntil, setRepeatUntil] = useState(format(new Date(defaultStart.getTime() + 28 * 86400000), "yyyy-MM-dd"));

  const tagsResult = useQuery(GET_SHIFT_TAGS, { variables: { makerspaceID } });
  const tags: ShiftTag[] = (tagsResult.data as any)?.shiftTags ?? [];
  const staffResult = useQuery(GET_SHIFT_STAFF, { variables: { makerspaceID } });
  const staff: ShiftPerson[] = (staffResult.data as any)?.shiftStaff ?? [];

  const done = { refetchQueries: ["Shifts", "ShiftWarnings"], awaitRefetchQueries: true };
  const [createShift, createResult] = useMutation(CREATE_SHIFT, {
    ...done,
    onError: (e) => toast.error(e.message),
    onCompleted: (data: any) => { toast.success(`Created ${data.createShift.length} shift(s)`); onClose(); },
  });
  const [updateShift, updateResult] = useMutation(UPDATE_SHIFT, {
    ...done,
    onError: (e) => toast.error(e.message),
    onCompleted: () => { toast.success("Shift updated"); onClose(); },
  });

  function submit() {
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
      toast.error("End must be after start");
      return;
    }
    if (endDate.getTime() - startDate.getTime() > 24 * 3600 * 1000) {
      toast.error("A shift can be at most 24 hours");
      return;
    }
    if (editing) {
      updateShift({
        variables: {
          id: shift!.id,
          input: {
            title, notes,
            start: startDate.toISOString(), end: endDate.toISOString(),
            requiredTagID: tagID ? Number(tagID) : null,
          },
        },
      });
      return;
    }
    if (repeat && !repeatUntil) {
      toast.error("Choose a date to repeat until");
      return;
    }
    createShift({
      variables: {
        input: {
          makerspaceID,
          title, notes,
          start: startDate.toISOString(), end: endDate.toISOString(),
          requiredTagID: tagID ? Number(tagID) : null,
          assignedUserID: assignee ? Number(assignee) : null,
          ...(repeat ? { repeat: "WEEKLY", repeatUntil: new Date(`${repeatUntil}T23:59:59`).toISOString() } : {}),
        },
      },
    });
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{editing ? "Edit shift" : "New shift"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <TextField label="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField
            label="Start" type="datetime-local" value={start}
            onChange={(e) => setStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="End" type="datetime-local" value={end}
            onChange={(e) => setEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }}
          />
          <FormControl>
            <InputLabel shrink>Required tag</InputLabel>
            <Select label="Required tag" notched displayEmpty value={tagID} onChange={(e) => setTagID(e.target.value)}>
              <MenuItem value="">Anyone can claim</MenuItem>
              {tags.map((t) => <MenuItem key={t.id} value={String(t.id)}>{t.name}</MenuItem>)}
            </Select>
          </FormControl>
          {!editing ? (
            <>
              <FormControl>
                <InputLabel shrink>Assign to</InputLabel>
                <Select label="Assign to" notched displayEmpty value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  <MenuItem value="">Nobody (open and claimable)</MenuItem>
                  {staff.map((p) => <MenuItem key={p.id} value={String(p.id)}>{personName(p)}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControlLabel
                control={<Switch checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />}
                label="Repeat weekly"
              />
              {repeat ? (
                <TextField
                  label="Repeat until" type="date" value={repeatUntil}
                  onChange={(e) => setRepeatUntil(e.target.value)} slotProps={{ inputLabel: { shrink: true } }}
                />
              ) : null}
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Edits apply to this shift only. Use the shift's Manage section to assign or release people.
            </Typography>
          )}
          <TextField label="Notes (optional)" multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={submit} disabled={createResult.loading || updateResult.loading}>
          {editing ? "Save" : "Create"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ShiftTagManager({ makerspaceID, onClose }: { makerspaceID: number, onClose: () => void }) {
  const tagsResult = useQuery(GET_SHIFT_TAGS, { variables: { makerspaceID } });
  const tags: ShiftTag[] = (tagsResult.data as any)?.shiftTags ?? [];
  const [name, setName] = useState("");
  const opts = { refetchQueries: ["ShiftTags", "Shifts"], onError: (e: Error) => toast.error(e.message) };
  const [createTag] = useMutation(CREATE_SHIFT_TAG, { ...opts, onCompleted: () => setName("") });
  const [deleteTag] = useMutation(DELETE_SHIFT_TAG, opts);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Shift tags</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <Typography variant="body2" color="text.secondary">
            Tag a shift to limit who can claim it. Assign tags to staff from the People page.
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {tags.map((t) => (
              <Chip key={t.id} label={t.name} onDelete={() => {
                if (confirm(`Delete tag "${t.name}"? Shifts using it become open to everyone.`)) {
                  deleteTag({ variables: { id: t.id } });
                }
              }} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField size="small" label="New tag" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
            <Button variant="contained" disabled={!name.trim()} onClick={() => createTag({ variables: { makerspaceID, name: name.trim() } })}>
              Add
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Done</Button></DialogActions>
    </Dialog>
  );
}
