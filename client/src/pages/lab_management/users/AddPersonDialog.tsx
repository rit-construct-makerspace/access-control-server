import { useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { toast } from "react-toastify";

const CREATE_UNCLAIMED_USER = gql`
  mutation CreateUnclaimedUser($email: String!) {
    createUnclaimedUser(email: $email) {
      id
    }
  }
`;

interface AddPersonDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (userID: string) => void;
}

export default function AddPersonDialog({ open, onClose, onCreated }: AddPersonDialogProps) {
  const [email, setEmail] = useState("");
  const [createUser, { loading }] = useMutation<{ createUnclaimedUser: { id: string } }>(CREATE_UNCLAIMED_USER);

  const submit = () => {
    createUser({ variables: { email } })
      .then((res) => {
        toast.success(`Invite sent to ${email.trim()}`);
        setEmail("");
        onClose();
        if (res.data) onCreated(res.data.createUnclaimedUser.id);
      })
      .catch((err) => toast.error(err.message));
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Add Person</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Creates an unclaimed account and emails them an invite to finish setting it up. You can
          set staff permissions, issue credits and link an ID card before they log in.
        </Typography>
        <TextField
          autoFocus
          fullWidth
          type="email"
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && email.trim() !== "") submit(); }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={loading || email.trim() === ""} onClick={submit}>
          Create & Send Invite
        </Button>
      </DialogActions>
    </Dialog>
  );
}
