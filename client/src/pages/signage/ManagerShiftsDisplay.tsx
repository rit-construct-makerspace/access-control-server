import { useQuery } from "@apollo/client/react";
import { useParams } from "react-router-dom";
import { Alert, Box, Chip, Divider, Stack, Typography } from "@mui/material";
import RequestWrapper2 from "../../common/RequestWrapper2";
import UserAvatar from "../../common/UserAvatar";
import { GET_SHIFT_OVERVIEW, OpenShiftEntry, ShiftOverview, ShiftOverviewEntry } from "../../queries/shiftDisplayQueries";

const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York", hourCycle: "h12" });

function formatRange(start: string, end: string) {
  return `${timeFormat.format(new Date(start))} - ${timeFormat.format(new Date(end))}`;
}

function PersonRow({ entry, showMakerspace }: { entry: ShiftOverviewEntry, showMakerspace: boolean }) {
  return (
    <Stack direction="row" alignItems="center" spacing={2}>
      <UserAvatar
        firstName={entry.user.firstName}
        lastName={entry.user.lastName}
        profilePicture={entry.user.profilePicture}
        size={64}
        fontSize={28}
      />
      <Stack>
        <Typography variant="h4" fontWeight="bold">
          {`${entry.user.preferredName?.trim() || entry.user.firstName} ${entry.user.lastName}`}
          {entry.status === "pending" && <Chip label="Unconfirmed" color="warning" size="small" sx={{ ml: 1 }} />}
        </Typography>
        <Typography variant="h6" color="text.secondary">
          {[showMakerspace ? entry.makerspaceName : null, formatRange(entry.start, entry.end)].filter(Boolean).join(" • ")}
        </Typography>
      </Stack>
    </Stack>
  );
}

function PeopleSection({ title, entries, empty, showMakerspace }: { title: string, entries: ShiftOverviewEntry[], empty: string, showMakerspace: boolean }) {
  return (
    <Stack spacing={2} flex={1} minWidth={320}>
      <Typography variant="h3" color="primary" fontWeight="bold">{title}</Typography>
      {entries.length === 0
        ? <Typography variant="h5" color="text.secondary">{empty}</Typography>
        : entries.map((e) => <PersonRow key={e.assignmentID} entry={e} showMakerspace={showMakerspace} />)}
    </Stack>
  );
}

function OpenShifts({ openShifts, showMakerspace }: { openShifts: OpenShiftEntry[], showMakerspace: boolean }) {
  if (openShifts.length === 0) {
    return <Alert severity="success" sx={{ fontSize: 32 }}>Coverage is full for the next hour</Alert>;
  }

  return (
    <Stack spacing={1.5}>
      {openShifts.map((o) => (
        <Alert
          key={`${o.shiftID}-${o.start}`}
          severity={o.uncoveredNow ? "error" : "warning"}
          variant={o.uncoveredNow ? "filled" : "outlined"}
          sx={{ fontSize: o.uncoveredNow ? 36 : 28, alignItems: "center" }}
        >
          <Box fontWeight="bold">
            {o.uncoveredNow ? "Unfilled now" : "Uncovered soon"}
            {` • ${formatRange(o.start, o.end)}`}
            {showMakerspace && ` • ${o.makerspaceName}`}
            {o.title && ` • ${o.title}`}
            {o.requiredTag && ` • needs ${o.requiredTag.name}`}
          </Box>
        </Alert>
      ))}
    </Stack>
  );
}

/**
 * Internal display for managers: gaps in coverage right now or in the next hour come first, then who is on
 * shift and who starts soon. Shows one makerspace, or every makerspace the viewer manages.
 */
export default function ManagerShiftsDisplay() {
  const { makerspaceID } = useParams<{ makerspaceID?: string }>();

  const result = useQuery(GET_SHIFT_OVERVIEW, {
    variables: { makerspaceID: makerspaceID ? Number(makerspaceID) : null },
    pollInterval: 30000
  });

  return (
    <RequestWrapper2 result={result} render={(data) => {
      const overview: ShiftOverview = data.shiftOverview;
      const showMakerspace = !makerspaceID;

      return (
        <Stack p="30px" spacing={3} minHeight="100vh" divider={<Divider flexItem />}>
          {overview.current.length === 0 && (
            <Alert severity="error" variant="filled" sx={{ fontSize: 40 }}>No staff are on duty currently</Alert>
          )}
          <Stack spacing={1.5}>
            <Typography variant="h3" fontWeight="bold" color={overview.openShifts.some((o) => o.uncoveredNow) ? "error" : "primary"}>
              {overview.openShifts.some((o) => o.uncoveredNow) ? "Some shifts currently unfilled" : "Coverage gaps"}
            </Typography>
            <OpenShifts openShifts={overview.openShifts} showMakerspace={showMakerspace} />
          </Stack>
          <Stack direction="row" spacing={6} flexWrap="wrap" useFlexGap>
            <PeopleSection title="On shift now" entries={overview.current} empty="Nobody is on shift" showMakerspace={showMakerspace} />
            <PeopleSection title="Coming on in the next hour" entries={overview.upcoming} empty="Nobody else is starting soon" showMakerspace={showMakerspace} />
          </Stack>
        </Stack>
      );
    }} />
  );
}
