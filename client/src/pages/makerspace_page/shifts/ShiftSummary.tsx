import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, Typography
} from "@mui/material";
import { Shift, formatRange } from "./shiftUtils";

/** A block on the calendar: someone's assigned time, or an unclaimed gap */
export interface ShiftBlock {
  shift: Shift;
  kind: "assigned" | "open";
  claimable: boolean;
  mine: boolean;
  pending: boolean;
  personID?: number;
  personName?: string;
  title: string;
  start: Date;
  end: Date;
}

/** One time range where the same people are working and the same number of gaps are open */
export interface SummaryEvent {
  summary: true;
  start: Date;
  end: Date;
  title: string;
  people: { id: number, name: string }[];
  openCount: number;
  mine: boolean;
  blocks: ShiftBlock[];
}

function shortName(full: string) {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

export function summarizeBlocks(blocks: ShiftBlock[]): SummaryEvent[] {
  const bounds = Array.from(new Set(blocks.flatMap((b) => [b.start.getTime(), b.end.getTime()]))).sort((a, b) => a - b);
  const intervals: SummaryEvent[] = [];

  for (let i = 0; i < bounds.length - 1; i++) {
    const from = bounds[i];
    const to = bounds[i + 1];
    const active = blocks.filter((b) => b.start.getTime() <= from && b.end.getTime() >= to);
    if (active.length === 0) continue;

    const people = new Map<number, string>();
    active.forEach((b) => {
      if (b.kind === "assigned" && b.personID !== undefined) people.set(b.personID, b.personName ?? "Unknown");
    });
    const peopleList = Array.from(people, ([id, name]) => ({ id, name })).sort((a, b) => a.id - b.id);
    const openCount = active.filter((b) => b.kind === "open").length;
    const mine = active.some((b) => b.mine);

    const prev = intervals[intervals.length - 1];
    const sameAsPrev = prev
      && prev.end.getTime() === from
      && prev.openCount === openCount
      && prev.mine === mine
      && prev.people.length === peopleList.length
      && prev.people.every((p, idx) => p.id === peopleList[idx].id);

    if (sameAsPrev) {
      prev.end = new Date(to);
      active.forEach((b) => { if (!prev.blocks.includes(b)) prev.blocks.push(b); });
    } else {
      intervals.push({
        summary: true, start: new Date(from), end: new Date(to), title: "",
        people: peopleList, openCount, mine, blocks: [...active],
      });
    }
  }

  intervals.forEach((s) => {
    s.title = `${s.people.length} staff${s.openCount ? ` · ${s.openCount} open` : ""}`;
  });
  return intervals;
}

export function SummaryEventContent({ event }: { event: SummaryEvent }) {
  const names = event.people.map((p) => shortName(p.name));
  return (
    <Stack>
      <strong>{event.title}</strong>
      {names.length ? <span style={{ whiteSpace: "normal", lineHeight: 1.2 }}>{names.join(", ")}</span> : null}
    </Stack>
  );
}

interface SummaryDialogProps {
  event: SummaryEvent;
  onClose: () => void;
  onSelectShift: (shift: Shift) => void;
}

export function SummaryDialog({ event, onClose, onSelectShift }: SummaryDialogProps) {
  const assigned = event.blocks.filter((b) => b.kind === "assigned");
  const open = event.blocks.filter((b) => b.kind === "open");

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{formatRange(event.start, event.end)}</DialogTitle>
      <DialogContent>
        <Stack spacing={1} mt={1}>
          <Typography fontWeight="bold">Working ({event.people.length})</Typography>
          {assigned.length === 0 ? <Typography color="text.secondary">Nobody</Typography> : null}
          {assigned.map((b, i) => (
            <Stack key={i} direction="row" justifyContent="space-between" alignItems="center">
              <Stack>
                <Typography>{b.personName}{b.mine ? " (you)" : ""}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {b.shift.title || "Shift"} · {formatRange(b.start, b.end)}
                </Typography>
              </Stack>
              <Button size="small" onClick={() => onSelectShift(b.shift)}>Open shift</Button>
            </Stack>
          ))}
          {open.length ? (
            <>
              <Divider />
              <Typography fontWeight="bold">Open ({open.length})</Typography>
              {open.map((b, i) => (
                <Stack key={i} direction="row" justifyContent="space-between" alignItems="center">
                  <Stack>
                    <Typography>{b.shift.title || "Shift"}{b.shift.requiredTag ? ` (requires ${b.shift.requiredTag.name})` : ""}</Typography>
                    <Typography variant="body2" color="text.secondary">{formatRange(b.start, b.end)}</Typography>
                  </Stack>
                  <Button size="small" onClick={() => onSelectShift(b.shift)}>{b.claimable ? "Claim…" : "View"}</Button>
                </Stack>
              ))}
            </>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}
