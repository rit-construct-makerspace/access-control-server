import { useEffect, useMemo, useState } from "react";
import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl,
  InputLabel, MenuItem, Select, Stack, Typography
} from "@mui/material";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import {
  ACCEPT_SHIFT_ASSIGNMENT, ASSIGN_SHIFT, CLAIM_SHIFT, DELETE_SHIFT, GET_SHIFT_STAFF,
  REJECT_SHIFT_ASSIGNMENT, RELEASE_SHIFT
} from "../../../queries/shiftQueries";
import { Shift, ShiftPerson, ShiftSettings, ShiftWarning, formatRange, personName, slotOptions } from "./shiftUtils";

interface ShiftDialogProps {
  shift: Shift;
  userID: number;
  isManager: boolean;
  canClaim: boolean;
  settings: ShiftSettings;
  onClose: () => void;
  onEdit: () => void;
}

const REFETCH = ["Shifts", "ShiftWarnings"];

function showWarnings(warnings: ShiftWarning[] | undefined) {
  (warnings ?? []).forEach((w) => toast.warning(w.message, { autoClose: 10000 }));
}

export default function ShiftDialog({ shift, userID, isManager, canClaim, settings, onClose, onEdit }: ShiftDialogProps) {
  const opts = { refetchQueries: REFETCH, awaitRefetchQueries: true };
  const onError = (e: Error) => toast.error(e.message);

  const [accept] = useMutation(ACCEPT_SHIFT_ASSIGNMENT, { ...opts, onError, onCompleted: () => toast.success("Shift accepted") });
  const [reject] = useMutation(REJECT_SHIFT_ASSIGNMENT, { ...opts, onError, onCompleted: () => toast.success("Shift rejected; it is now claimable") });
  const [claim] = useMutation(CLAIM_SHIFT, { ...opts, onError });
  const [assign] = useMutation(ASSIGN_SHIFT, { ...opts, onError });
  const [release] = useMutation(RELEASE_SHIFT, { ...opts, onError, onCompleted: () => toast.success("Released as claimable") });
  const [deleteShift] = useMutation(DELETE_SHIFT, { ...opts, onError, onCompleted: () => { toast.success("Shift deleted"); onClose(); } });

  const staffResult = useQuery(GET_SHIFT_STAFF, { variables: { makerspaceID: shift.makerspaceID }, skip: !isManager });
  const staff: ShiftPerson[] = (staffResult.data as any)?.shiftStaff ?? [];

  const segments = shift.openSegments;
  const [segmentIndex, setSegmentIndex] = useState(0);
  const segment = segments[Math.min(segmentIndex, segments.length - 1)];
  const options = useMemo(
    () => segment ? slotOptions(new Date(segment.start), new Date(segment.end), settings.slotMinutes) : [],
    [segment, settings.slotMinutes]
  );
  const [claimStart, setClaimStart] = useState<number>(0);
  const [claimEnd, setClaimEnd] = useState<number>(0);
  useEffect(() => {
    setClaimStart(0);
    setClaimEnd(Math.max(options.length - 1, 0));
  }, [options]);

  const [assignUser, setAssignUser] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function doClaim() {
    if (!segment || claimEnd <= claimStart) {
      toast.error("Choose an end time after the start time");
      return;
    }
    const res = await claim({ variables: { shiftID: shift.id, start: options[claimStart].toISOString(), end: options[claimEnd].toISOString() } });
    if (res.data) {
      toast.success("Shift claimed");
      showWarnings((res.data as any).claimShift.warnings);
      onClose();
    }
  }

  async function doAssign() {
    if (!assignUser) return;
    // Fills the open time; to replace existing coverage, release it first
    const res = await assign({ variables: { shiftID: shift.id, userID: Number(assignUser), ...(segment ? { start: segment.start, end: segment.end } : {}) } });
    if (res.data) {
      toast.success("Shift assigned");
      showWarnings((res.data as any).assignShift.warnings);
      onClose();
    }
  }

  async function doAssignWhole() {
    if (!assignUser) return;
    const res = await assign({ variables: { shiftID: shift.id, userID: Number(assignUser), start: shift.start, end: shift.end } });
    if (res.data) {
      toast.success("Shift assigned (replacing previous coverage)");
      showWarnings((res.data as any).assignShift.warnings);
      onClose();
    }
  }

  const timeLabel = (d: Date) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {shift.title || "Shift"}
        {shift.requiredTag ? <Chip size="small" color="secondary" label={shift.requiredTag.name} sx={{ ml: 1 }} /> : null}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <Typography>{formatRange(new Date(shift.start), new Date(shift.end))}</Typography>
          {shift.notes ? <Typography color="text.secondary">{shift.notes}</Typography> : null}
          {shift.seriesID ? <Chip size="small" label="Repeats weekly" sx={{ alignSelf: "flex-start" }} /> : null}

          <Divider />
          <Typography fontWeight="bold">Working</Typography>
          {shift.assignments.length === 0 ? <Typography color="text.secondary">Nobody yet</Typography> : null}
          {shift.assignments.map((a) => {
            const mine = a.userID === userID;
            return (
              <Stack key={a.id} direction="row" spacing={1} alignItems="center" justifyContent="space-between" flexWrap="wrap">
                <Stack>
                  <Typography>{personName(a.user)}{mine ? " (you)" : ""}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatRange(new Date(a.start), new Date(a.end))}{a.status === "pending" ? " · awaiting response" : ""}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1}>
                  {mine && a.status === "pending"
                    ? <Button size="small" variant="contained" onClick={() => accept({ variables: { id: a.id } })}>Accept</Button>
                    : null}
                  {mine
                    ? <Button size="small" color="error" onClick={() => reject({ variables: { id: a.id } })}>Reject</Button>
                    : null}
                  {isManager
                    ? <Button size="small" onClick={() => release({ variables: { shiftID: shift.id, start: a.start, end: a.end } })}>Release</Button>
                    : null}
                </Stack>
              </Stack>
            );
          })}

          {segments.length > 0 ? (
            <>
              <Divider />
              <Typography fontWeight="bold">Open (claimable) time</Typography>
              {segments.length > 1 ? (
                <FormControl size="small">
                  <InputLabel>Open block</InputLabel>
                  <Select label="Open block" value={Math.min(segmentIndex, segments.length - 1)} onChange={(e) => setSegmentIndex(Number(e.target.value))}>
                    {segments.map((s, i) => (
                      <MenuItem key={i} value={i}>{formatRange(new Date(s.start), new Date(s.end))}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <Typography>{formatRange(new Date(segments[0].start), new Date(segments[0].end))}</Typography>
              )}
              {canClaim ? <Stack direction="row" spacing={1}>
                <FormControl size="small" fullWidth>
                  <InputLabel>From</InputLabel>
                  <Select label="From" value={claimStart} onChange={(e) => setClaimStart(Number(e.target.value))}>
                    {options.slice(0, -1).map((d, i) => <MenuItem key={i} value={i}>{timeLabel(d)}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>To</InputLabel>
                  <Select label="To" value={claimEnd} onChange={(e) => setClaimEnd(Number(e.target.value))}>
                    {options.map((d, i) => i > claimStart ? <MenuItem key={i} value={i}>{timeLabel(d)}</MenuItem> : null)}
                  </Select>
                </FormControl>
              </Stack> : null}
              {canClaim
                ? <Button variant="contained" onClick={doClaim}>Claim selected time</Button>
                : <Alert severity="info">Only staff tagged "{shift.requiredTag?.name}" can claim this shift.</Alert>}
            </>
          ) : null}

          {isManager ? (
            <>
              <Divider />
              <Typography fontWeight="bold">Manage</Typography>
              <FormControl size="small">
                <InputLabel>Assign to</InputLabel>
                <Select label="Assign to" value={assignUser} onChange={(e) => setAssignUser(e.target.value)}>
                  {staff.map((p) => <MenuItem key={p.id} value={String(p.id)}>{personName(p)}</MenuItem>)}
                </Select>
              </FormControl>
              <Stack direction="row" spacing={1}>
                <Button disabled={!assignUser || segments.length === 0} onClick={doAssign}>Assign open time</Button>
                <Button disabled={!assignUser} onClick={doAssignWhole}>Assign whole shift (replace)</Button>
              </Stack>
              <Stack direction="row" spacing={1}>
                <Button onClick={onEdit}>Edit shift</Button>
                <Button color="error" onClick={() => setConfirmDelete(true)}>Delete…</Button>
              </Stack>
              {confirmDelete ? (
                <Alert severity="warning" action={<Button size="small" onClick={() => setConfirmDelete(false)}>Cancel</Button>}>
                  <Stack spacing={1} alignItems="flex-start">
                    <Typography>Delete this shift{shift.seriesID ? " — it repeats weekly" : ""}?</Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Button size="small" color="error" variant="outlined" onClick={() => deleteShift({ variables: { id: shift.id, scope: "THIS" } })}>
                        This shift
                      </Button>
                      {shift.seriesID ? (
                        <>
                          <Button size="small" color="error" variant="outlined" onClick={() => deleteShift({ variables: { id: shift.id, scope: "THIS_AND_FOLLOWING" } })}>
                            This and following
                          </Button>
                          <Button size="small" color="error" variant="outlined" onClick={() => deleteShift({ variables: { id: shift.id, scope: "ALL" } })}>
                            All repeats
                          </Button>
                        </>
                      ) : null}
                    </Stack>
                  </Stack>
                </Alert>
              ) : null}
            </>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
