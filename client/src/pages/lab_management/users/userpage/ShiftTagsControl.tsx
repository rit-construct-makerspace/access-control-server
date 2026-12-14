import { Chip, Stack, Typography } from "@mui/material";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { useCurrentUser } from "../../../../common/CurrentUserProvider";
import { isManagerFor } from "../../../../common/PrivilegeUtils";
import { FullMakerspace, GET_FULL_MAKERSPACES } from "../../../../queries/makerspaceQueries";
import { GET_SHIFT_TAGS, GET_USER_SHIFT_TAGS, SET_USER_SHIFT_TAGS } from "../../../../queries/shiftQueries";
import { ShiftTag } from "../../../makerspace_page/shifts/shiftUtils";

interface MakerspaceShiftTagsProps {
  userID: number;
  makerspaceID: number;
  makerspaceName: string;
}

function MakerspaceShiftTags({ userID, makerspaceID, makerspaceName }: MakerspaceShiftTagsProps) {
  const allTagsResult = useQuery(GET_SHIFT_TAGS, { variables: { makerspaceID } });
  const userTagsResult = useQuery(GET_USER_SHIFT_TAGS, { variables: { userID, makerspaceID } });
  const [setTags] = useMutation(SET_USER_SHIFT_TAGS, {
    refetchQueries: ["UserShiftTags"],
    onError: (e) => toast.error(e.message),
  });

  const allTags: ShiftTag[] = (allTagsResult.data as any)?.shiftTags ?? [];
  const userTagIDs = ((userTagsResult.data as any)?.userShiftTags ?? []).map((t: ShiftTag) => t.id) as number[];

  function toggle(tagID: number) {
    const next = userTagIDs.includes(tagID) ? userTagIDs.filter((id) => id !== tagID) : [...userTagIDs, tagID];
    setTags({ variables: { userID, makerspaceID, tagIDs: next } });
  }

  return (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">{makerspaceName}</Typography>
      {allTags.length === 0
        ? <Typography variant="body2">No shift tags exist yet. Create them on the Shifts page.</Typography>
        : (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {allTags.map((t) => (
              <Chip
                key={t.id}
                label={t.name}
                color={userTagIDs.includes(t.id) ? "primary" : "default"}
                variant={userTagIDs.includes(t.id) ? "filled" : "outlined"}
                onClick={() => toggle(t.id)}
              />
            ))}
          </Stack>
        )}
    </Stack>
  );
}

/** Manager-only editor for the shift tags a staff member holds, per makerspace */
export default function ShiftTagsControl({ user }: { user: any }) {
  const currentUser = useCurrentUser();
  const makerspacesResult = useQuery(GET_FULL_MAKERSPACES);
  const makerspaces: FullMakerspace[] = (makerspacesResult.data as any)?.makerspaces ?? [];

  const targetSpaces = new Set<number>([...(user.staff ?? []), ...(user.manager ?? [])].map(Number));
  const editable = makerspaces.filter((m) => targetSpaces.has(Number(m.id)) && isManagerFor(currentUser, Number(m.id)));

  if (editable.length === 0) return null;

  return (
    <Stack spacing={1} mt={2}>
      <Typography variant="h6">Shift tags</Typography>
      {editable.map((m) => (
        <MakerspaceShiftTags key={m.id} userID={Number(user.id)} makerspaceID={Number(m.id)} makerspaceName={m.name} />
      ))}
    </Stack>
  );
}
