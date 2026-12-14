import { Avatar, SxProps } from "@mui/material";
import { stringAvatar } from "./avatarGenerator";
import { makeCDNLink } from "./ImageFinder";

interface UserAvatarProps {
  firstName: string;
  lastName: string;
  /** Id of the uploaded profile picture; without one the user's initials are shown */
  profilePicture?: string | null;
  size?: number | string;
  fontSize?: number;
  sx?: SxProps;
}

export default function UserAvatar({ firstName, lastName, profilePicture, size = 40, fontSize = 18, sx = {} }: UserAvatarProps) {
  return (
    <Avatar
      alt={`Profile picture for ${firstName} ${lastName}`}
      src={profilePicture ? makeCDNLink(profilePicture) : undefined}
      {...stringAvatar(firstName, lastName, { width: size, height: size, fontSize, ...sx })}
    />
  );
}
