import { Card, CardActionArea, Chip, Stack, Typography } from "@mui/material";
import { PartialUser } from "../../../queries/userQueries";
import PrivilegeChip from "./PrivilegeChip";
import UserAvatar from "../../../common/UserAvatar";

interface UserCardProps {
  user: PartialUser;
  onClick: () => void;
}

export default function UserCard({ user, onClick }: UserCardProps) {
  const fullName = `${user.firstName} ${user.lastName}`.trim();
  return (
    <Card elevation={2} sx={{
      mr: 2, mb: 2
    }}>
      <CardActionArea sx={{ p: 2, height: "100%" }} onClick={onClick}>
        <Stack alignItems="center" spacing={1.5} height="100%">
          <UserAvatar
            firstName={user.firstName}
            lastName={user.lastName}
            profilePicture={user.profilePicture}
            size={80}
            fontSize={36}
          />

          <Typography
            variant="body1"
            fontWeight={500}
            width={120}
            textAlign="center"
            lineHeight={1.25}
            flex={1}
            sx={{ overflowWrap: "anywhere" }}
          >
            {fullName}
            {user.username && user.username !== fullName && (
              <>
                <br />
                <Typography variant="caption" fontWeight={200} lineHeight={1} component="span">
                  {user.username}
                </Typography>
              </>
            )}
          </Typography>

          <PrivilegeChip user={user} />
          {user.claimed === false && <Chip label="Unclaimed" variant="outlined" size="small" color="warning" />}
        </Stack>
      </CardActionArea>
    </Card>
  );
}
