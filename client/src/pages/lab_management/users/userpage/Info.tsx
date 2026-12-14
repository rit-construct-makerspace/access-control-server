import { Alert, Button, Stack, Typography } from "@mui/material";
import { useIsMobile } from "../../../../common/IsMobileProvider";
import UserAvatar from "../../../../common/UserAvatar";
import FileUploadButton from "../../../../common/FileUploadButton";
import { useMutation } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { toast } from "react-toastify";
import { GET_USER, SET_USER_PROFILE_PICTURE } from "../../../../queries/userQueries";
import { useNavigate, useParams } from "react-router-dom";
import HistoryIcon from "@mui/icons-material/History";
import BadgeIcon from "@mui/icons-material/Badge";
import InfoBlob from "../InfoBlob";
import SignupAnswerBlobs from "../SignupAnswerBlobs";
import { format, parseISO } from "date-fns";

const SEND_FORGOT_ID_EMAIL = gql`
  mutation SendForgotIdEmail($userID: ID!, $makerspaceID: ID!) {
      sendForgotIdEmail(userID: $userID, makerspaceID: $makerspaceID)
  }
`;


interface InfoProps {
  user: any;
}

export default function Info(props: InfoProps) {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { makerspaceID } = useParams<{ makerspaceID: string }>();

  const [setProfilePicture] = useMutation(SET_USER_PROFILE_PICTURE, {
    refetchQueries: [{ query: GET_USER, variables: { id: props.user.id } }],
    onCompleted: () => toast.success("Profile picture updated", { position: "bottom-left" }),
    onError: (e) => toast.error(e.message, { position: "bottom-left" }),
  });
  const [sendForgotId, { loading: sendingForgotId }] = useMutation(SEND_FORGOT_ID_EMAIL, {
    onCompleted: () => toast.success("Reminder email sent", { position: "bottom-left" }),
    onError: (e) => toast.error(e.message, { position: "bottom-left" }),
  });

  return (
    <Stack>
      <Stack direction="row" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={2}>
          {
            isMobile
              ? null
              : <UserAvatar
                firstName={props.user.firstName}
                lastName={props.user.lastName}
                profilePicture={props.user.profilePicture}
                size={80}
                fontSize={35}
              />
          }
          <Stack>
            <Typography variant={isMobile ? "h6" : "h5"} component="div" fontWeight={500}>
              {`${props.user.firstName} ${props.user.lastName} (${props.user.username})`}
            </Typography>
            <Typography>{props.user.pronouns}</Typography>
            <Stack direction="row" spacing={1} mt={0.5}>
              <FileUploadButton
                text={props.user.profilePicture ? "Change picture" : "Upload picture"}
                variant="outlined"
                endpoint="/api/uploads/profile-picture" cropAspect={1} cropRound displayWidth={240}
                accept="image/png,image/jpeg,image/gif,image/webp"
                unsupportedMessage="profile pictures must be PNG, JPEG, GIF or WebP"
                onUpload={(fileID) => setProfilePicture({ variables: { userID: props.user.id, fileID } })}
              />
              {
                props.user.profilePicture &&
                <Button
                  color="error"
                  onClick={() => setProfilePicture({ variables: { userID: props.user.id, fileID: null } })}
                >
                  Remove
                </Button>
              }
            </Stack>
          </Stack>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ height: "max-content" }}>
        <Button
          startIcon={<BadgeIcon />}
          variant="outlined"
          disabled={sendingForgotId}
          onClick={() => sendForgotId({ variables: { userID: props.user.id, makerspaceID } })}
          size={isMobile ? "small" : undefined}
        >
          Forgot ID
        </Button>
        <Button
          startIcon={<HistoryIcon />}
          variant="contained"
          color="secondary"
          onClick={() => navigate(`/makerspace/${makerspaceID}/history?q=<user:${props.user.id}:`)}
          size={isMobile ? "small" : undefined}
        >
          View logs
        </Button>
        </Stack>
      </Stack>
      {
        isMobile ? null
          : <Stack direction={isMobile ? "row" : "row"} spacing={isMobile ? undefined : 6} justifyContent={isMobile ? "space-between" : undefined}>
            <InfoBlob
              label="Member Since"
              value={format(parseISO(props.user.registrationDate), "MM/dd/yyyy")}
            />
            <SignupAnswerBlobs user={props.user} />
          </Stack>
      }
      {
        props.user.archived && <Alert severity="warning" variant="filled">This user is archived!</Alert>
      }
    </Stack>
  )
}