import { useState } from "react";
import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Stack, Typography } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useCurrentUser } from "../../../../common/CurrentUserProvider";

const USER_DELETION_ENABLED = gql`
  query UserDeletionEnabled {
    userDeletionEnabled
  }
`;

const DELETE_USER = gql`
  mutation DeleteUser($userID: ID!) {
    deleteUser(userID: $userID)
  }
`;

/** Testing-only control; renders nothing unless the server enables ALLOW_USER_DELETION, the viewer is an admin, and the page is for someone else */
export default function DeleteUserControl(props: { user: any }) {
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  const { makerspaceID } = useParams<{ makerspaceID: string }>();
  const [open, setOpen] = useState(false);

  const { data } = useQuery<{ userDeletionEnabled: boolean }>(USER_DELETION_ENABLED);
  const [deleteUser, { loading }] = useMutation(DELETE_USER, {
    onCompleted: () => {
      toast.success("User removed from database", { position: "bottom-left" });
      navigate(`/makerspace/${makerspaceID}/people`);
    },
    onError: (e) => toast.error(e.message, { position: "bottom-left" }),
  });

  if (!data?.userDeletionEnabled || !currentUser.admin || String(currentUser.id) === String(props.user.id)) {
    return null;
  }

  return (
    <Stack mt={2} spacing={1}>
      <Typography variant="h6">Testing</Typography>
      <Button color="error" variant="outlined" onClick={() => setOpen(true)} sx={{ width: "max-content" }}>
        Remove user from database
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>Remove user from database?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This permanently deletes {props.user.firstName} {props.user.lastName} along with their credits, training,
            logs and every other record tied to them. It cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            disabled={loading}
            onClick={() => deleteUser({ variables: { userID: props.user.id } })}
          >
            Delete permanently
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
