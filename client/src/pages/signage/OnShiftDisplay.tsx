import { useQuery } from "@apollo/client/react";
import { useParams } from "react-router-dom";
import { Chip, Divider, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import RequestWrapper2 from "../../common/RequestWrapper2";
import UserAvatar from "../../common/UserAvatar";
import { FullMakerspace, GET_MAKERSPACE_BY_ID } from "../../queries/makerspaceQueries";
import { GET_ON_SHIFT_NOW, OnShiftStaff } from "../../queries/shiftDisplayQueries";

/** Public display: who is on shift right now in one makerspace, and what they can help with */
export default function OnShiftDisplay() {
  const { makerspaceID } = useParams<{ makerspaceID: string }>();

  const makerspaceResult = useQuery(GET_MAKERSPACE_BY_ID, { variables: { id: makerspaceID }, pollInterval: 300000 });
  const onShiftResult = useQuery(GET_ON_SHIFT_NOW, { variables: { makerspaceID: Number(makerspaceID) }, pollInterval: 60000 });

  const [date, setDate] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const clock = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "numeric",
    timeZone: "America/New_York",
    hourCycle: "h12"
  }).format(date);

  return (
    <RequestWrapper2 result={makerspaceResult} render={(makerspaceData) => {
      const makerspace: FullMakerspace = makerspaceData.makerspaceByID;

      return (
        <Stack pt="25px" width="100%" minHeight="100vh" divider={<Divider orientation="horizontal" flexItem />}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" px="40px">
            <Typography fontSize={80} color="primary" fontWeight="bold">{makerspace.name} Staff On Shift</Typography>
            <Typography fontSize={80} fontWeight="bold">{clock}</Typography>
          </Stack>
          <RequestWrapper2 result={onShiftResult} render={(data) => {
            const staff: OnShiftStaff[] = data.onShiftNow;

            if (staff.length === 0) {
              return (
                <Stack flexGrow={1} alignItems="center" justifyContent="center" p="40px">
                  <Typography fontSize={80} textAlign="center" color="text.secondary">No staff are on shift right now</Typography>
                </Stack>
              );
            }

            return (
              <Stack direction="row" flexWrap="wrap" justifyContent="center" gap="40px" p="40px">
                {staff.map((s) => (
                  <Stack key={s.userID} alignItems="center" spacing={1} width={380}>
                    <UserAvatar firstName={s.firstName} lastName={s.lastInitial} profilePicture={s.profilePicture} size={240} fontSize={100} />
                    <Typography fontSize={54} fontWeight="bold" textAlign="center">{s.firstName}</Typography>
                    {s.pronouns && <Typography fontSize={32} color="text.secondary">{s.pronouns}</Typography>}
                    <Stack direction="row" flexWrap="wrap" justifyContent="center" gap="10px">
                      {s.tags.map((tag) => (
                        <Chip key={tag} label={tag} color="primary" sx={{ fontSize: 26, height: 48, borderRadius: 24 }} />
                      ))}
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            );
          }} />
        </Stack>
      );
    }} />
  );
}
