import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import { Button, CircularProgress, List, ListItemButton, ListItemText, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { toast } from "react-toastify";
import AddPersonDialog from "../users/AddPersonDialog";
import PrettyModal from "../../../common/PrettyModal";
import { useDebounce } from "../../../common/useDebounce";
import GET_USERS, { GET_USERS_LIMIT, PartialUser } from "../../../queries/userQueries";

const SET_CARD_TAG_ID = gql`
  mutation SetCardTagID($userID: ID!, $cardTagID: String!) {
    setCardTagID(userID: $userID, cardTagID: $cardTagID) {
      id
    }
  }
`;

interface AssociateCardModalProps {
  open: boolean;
  onClose: () => void;
  cardTagID: string;
}

export default function AssociateCardModal({ open, onClose, cardTagID }: AssociateCardModalProps) {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const debouncedSearch: string = useDebounce(search.trim(), 300);

  const usersResult = useQuery<{ usersLimit: PartialUser[] }>(GET_USERS_LIMIT, {
    variables: { searchText: debouncedSearch },
    skip: !open || debouncedSearch.length < 2,
  });
  const [setCardTagID, setCardTagIDResult] = useMutation(SET_CARD_TAG_ID);

  const users = debouncedSearch.length < 2 ? [] : usersResult.data?.usersLimit ?? [];

  function associate(userID: string | number, name?: string) {
    setCardTagID({
      variables: { userID, cardTagID },
      refetchQueries: [{ query: GET_USERS }],
    }).then(() => {
      toast.success(name ? `Card associated with ${name}` : "Card associated", { position: "bottom-left", autoClose: 3000 });
      setSearch("");
      onClose();
    });
  }

  return (
    <PrettyModal open={open} onClose={onClose}>
      <Typography variant="h5" mb={2}>Associate Card</Typography>
      <Typography variant="body2" mb={2}>
        Search for the person by name, username, or email, then choose them to link this card.
      </Typography>
      <TextField
        autoFocus
        fullWidth
        label="Find User"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {usersResult.loading && <CircularProgress size={24} sx={{ mt: 2 }} />}
      {debouncedSearch.length >= 2 && !usersResult.loading && users.length === 0 && (
        <Typography mt={2}>No users found.</Typography>
      )}
      <List>
        {users.map((user) => (
          <ListItemButton key={user.id} disabled={setCardTagIDResult.loading} onClick={() => associate(user.id, `${user.firstName} ${user.lastName}`)}>
            <ListItemText primary={`${user.firstName} ${user.lastName}`} secondary={user.username} />
          </ListItemButton>
        ))}
      </List>
      <Button fullWidth variant="outlined" onClick={() => setAddOpen(true)}>
        Create an account
      </Button>
      <AddPersonDialog open={addOpen} onClose={() => setAddOpen(false)} onCreated={(id) => associate(id)} />
    </PrettyModal>
  );
}
