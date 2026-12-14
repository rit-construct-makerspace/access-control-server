import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { GET_MY_SHIFT_CALENDAR_TOKEN, REGENERATE_SHIFT_CALENDAR_TOKEN, REVOKE_SHIFT_CALENDAR_TOKEN } from "../../../queries/shiftQueries";

export default function ShiftCalendarDialog({ onClose }: { onClose: () => void }) {
  const tokenResult = useQuery(GET_MY_SHIFT_CALENDAR_TOKEN, { fetchPolicy: "network-only" });
  const token: string | null = (tokenResult.data as any)?.myShiftCalendarToken ?? null;

  const refetchToken = [{ query: GET_MY_SHIFT_CALENDAR_TOKEN }];
  const [regenerate, regenerateResult] = useMutation(REGENERATE_SHIFT_CALENDAR_TOKEN, {
    refetchQueries: refetchToken,
    onError: (e) => toast.error(e.message),
  });
  const [revoke, revokeResult] = useMutation(REVOKE_SHIFT_CALENDAR_TOKEN, {
    refetchQueries: refetchToken,
    onError: (e) => toast.error(e.message),
    onCompleted: () => toast.success("Subscription link disabled"),
  });

  const feedUrl = token ? `${window.location.origin}/api/shifts/calendar/${token}.ics` : "";
  // webcal:// makes most calendar apps offer to subscribe rather than download
  const webcalUrl = feedUrl.replace(/^https?:/, "webcal:");

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link. Select it and copy manually.");
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Add shifts to your calendar</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <div>
            <Typography fontWeight="bold">Download</Typography>
            <Typography variant="body2" mb={1}>A snapshot of your shifts from every makerspace. It will not update later.</Typography>
            <Button variant="outlined" component="a" href="/api/shifts/calendar.ics" download="shifts.ics">Download .ics file</Button>
          </div>
          <div>
            <Typography fontWeight="bold">Live subscription</Typography>
            <Typography variant="body2" mb={1}>
              Subscribe in Google Calendar, Apple Calendar, or Outlook so your shifts stay up to date. Calendar apps check for changes on
              their own schedule, so updates can take anywhere from an hour to a day to appear.
            </Typography>
            {token ? (
              <Stack spacing={1}>
                <TextField size="small" fullWidth value={feedUrl} slotProps={{ input: { readOnly: true } }} onFocus={(e) => e.target.select()} />
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button variant="contained" onClick={copy}>Copy link</Button>
                  <Button component="a" href={webcalUrl}>Open in calendar app</Button>
                  <Button disabled={regenerateResult.loading} onClick={() => regenerate({ onCompleted: () => toast.success("New link created. Re-subscribe with it.") })}>Regenerate</Button>
                  <Button color="error" disabled={revokeResult.loading} onClick={() => revoke()}>Disable link</Button>
                </Stack>
                <Alert severity="info">Anyone with this link can see your shifts. If it is shared by accident, regenerate or disable it; the old link stops working immediately.</Alert>
              </Stack>
            ) : (
              <Button variant="contained" disabled={regenerateResult.loading || tokenResult.loading} onClick={() => regenerate()}>Create subscription link</Button>
            )}
          </div>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
