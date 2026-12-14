import { Button, Card, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import PrettyModal from "../../../common/PrettyModal";
import { Reservation } from "../../../types/Reservation";
import { useCurrentUser } from "../../../common/CurrentUserProvider";
import { isManager, isManagerOrSelf, isStaff, isStaffOrSelf } from "../../../common/PrivilegeUtils";
import { useMutation } from "@apollo/client/react";
import { DELETE_RESERVATION, SET_RESERVATION_APPROVAL } from "../../../queries/reservationQueries";
import { toast } from "react-toastify";

interface ReservationModalProps {
  open: boolean,
  onClose: () => void,
  reservation: Reservation | undefined
}

const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "long",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit"
});

export default function ReservationModal(props: ReservationModalProps) {
  const user = useCurrentUser();

  const [setReservationApproval] = useMutation(SET_RESERVATION_APPROVAL, { refetchQueries: ["Reservations"] });
  const [deleteReservation] = useMutation(DELETE_RESERVATION, { refetchQueries: ["Reservations"] });

  // Approving or denying someone else's reservation asks for an optional note that is emailed to them
  const [pendingAction, setPendingAction] = useState<"approve" | "delete">();
  const [note, setNote] = useState("");

  function closeModal() {
    setPendingAction(undefined);
    setNote("");
    props.onClose();
  }

  async function handleReservationApproval() {
    if (!props.reservation) {
      return;
    }

    try {
      await setReservationApproval({
        variables: {
          id: props.reservation.id,
          approve: !props.reservation.approved,
          note: note.trim() === "" ? undefined : note
        }
      });
      toast.success(`Reservation ${props.reservation.approved ? "Unapproved" : "Approved"}`);
    } catch (e) {
      toast.error("Failed to modify approval: " + e);
    }

    closeModal();
  }

  async function handleDeleteReservation() {
    if (!props.reservation) {
      return;
    }

    try {
      await deleteReservation({
        variables: {
          id: props.reservation.id,
          note: note.trim() === "" ? undefined : note
        }
      });
      toast.success("Deleted Reservation");
    } catch (e) {
      toast.error("Failed to delete reservation: " + e);
    }

    closeModal();
  }

  if (props.reservation === undefined) {
    return;
  }

  const isOwn = Number(props.reservation.user.id) === Number(user.id);
  const unapproving = props.reservation.approved;
  const denying = !props.reservation.approved && !isOwn;

  let answers: { id: string, label: string, values: string[] }[] = [];
  try {
    const parsed = props.reservation.answers ? JSON.parse(props.reservation.answers) : [];
    if (Array.isArray(parsed)) {
      answers = parsed;
    }
  } catch {
    answers = [];
  }

  return (
    <PrettyModal open={props.open} onClose={closeModal} width={"500px"}>
      <Stack spacing={2}>
        {
          isStaffOrSelf(user, Number(props.reservation.user.id))
            ? <Typography variant="h5">{`${props.reservation.user.firstName}'s (${props.reservation.user.username}) ${props.reservation.equipment.name} Reservation`}</Typography>
            : <Typography variant="h5">{`${props.reservation.equipment.name} Reservation`}</Typography>
        }
        <Card sx={{ width: "100%", padding: "10px" }} elevation={5}>
          <Stack spacing={2}>
            <Stack direction={"row"} justifyContent={"space-between"}>
              <Typography fontWeight={"bold"}>From:</Typography>
              <Typography>{formatter.format(Number(props.reservation.start))}</Typography>
            </Stack>
            <Stack direction={"row"} justifyContent={"space-between"}>
              <Typography fontWeight={"bold"}>To:</Typography>
              <Typography>{formatter.format(Number(props.reservation.end))}</Typography>
            </Stack>
          </Stack>
        </Card>
        {
          (isStaffOrSelf(user, Number(props.reservation.user.id)) && props.reservation.description !== "")
            ? <Stack>
              <Typography variant="subtitle1">Description:</Typography>
              <Typography>{props.reservation.description}</Typography>
            </Stack>
            : null
        }
        {
          isStaff(user) && answers.length > 0
            ? <Stack spacing={1}>
              <Typography variant="subtitle1">Reservation Form Responses:</Typography>
              {answers.map((a) => (
                <Stack key={a.id}>
                  <Typography fontWeight={"bold"}>{a.label}</Typography>
                  <Typography>{a.values.length > 0 ? a.values.join(", ") : "(no answer)"}</Typography>
                </Stack>
              ))}
            </Stack>
            : null
        }
        {
          pendingAction !== undefined
            ? <Stack spacing={2}>
              <TextField
                multiline
                minRows={3}
                label="Note to the reservation holder (optional)"
                helperText={`Included in the email telling them their reservation was ${pendingAction === "approve" ? "approved" : "denied"}.`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <Stack direction={"row"} justifyContent={"space-between"}>
                <Button color="info" variant="contained" onClick={() => { setPendingAction(undefined); setNote(""); }}>
                  Back
                </Button>
                <Button
                  color={pendingAction === "approve" ? "success" : "error"}
                  variant="contained"
                  onClick={pendingAction === "approve" ? handleReservationApproval : handleDeleteReservation}
                >
                  {pendingAction === "approve" ? "Approve & Email" : (denying ? "Deny & Email" : "Delete & Email")}
                </Button>
              </Stack>
            </Stack>
            : <Stack direction={"row"} justifyContent={"space-between"}>
              <Button
                color="info"
                variant="contained"
                onClick={closeModal}
              >
                Close
              </Button>
              <Stack direction={"row"} spacing={2}>
                {
                  isManager(user) ?
                    <Button
                      color={unapproving ? "warning" : "success"}
                      variant="contained"
                      onClick={unapproving ? handleReservationApproval : () => setPendingAction("approve")}
                    >
                      {unapproving ? "Unapprove" : "Approve"}
                    </Button>
                    : null
                }
                {
                  isManagerOrSelf(user, Number(props.reservation.user.id)) ?
                    <Button
                      color="error"
                      variant="contained"
                      onClick={isOwn ? handleDeleteReservation : () => setPendingAction("delete")}
                    >
                      {denying ? "Deny" : "Delete"}
                    </Button>
                    : null
                }
              </Stack>
            </Stack>
        }
      </Stack>
    </PrettyModal>
  );
}