import { useMutation } from "@apollo/client/react";
import { Button, Card, Checkbox, FormControlLabel, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import SaveIcon from "@mui/icons-material/Save";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import DeleteIcon from "@mui/icons-material/Delete";
import FileUploadButton from "../../../common/FileUploadButton";
import { makeCDNLink } from "../../../common/ImageFinder";
import { GET_EQUIPMENT_BY_ID, SET_EQUIPMENT_RESERVATION_FORM } from "../../../queries/equipmentQueries";
import { parseReservationBlocks, ReservationBlock } from "../../../types/ReservationForm";

function newId() {
  return "b" + Math.random().toString(36).slice(2, 8);
}

function BlockEditor(props: {
  block: ReservationBlock;
  onChange: (block: ReservationBlock) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { block } = props;
  const set = (updates: Partial<ReservationBlock>) => props.onChange({ ...block, ...updates });

  return (
    <Card variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="subtitle1" fontWeight="bold">
            {block.type === "markdown" ? "Text" : block.type === "image" ? "Image" : "Question"}
          </Typography>
          <Stack direction="row">
            <IconButton aria-label="Move up" onClick={() => props.onMove(-1)}><ArrowUpwardIcon /></IconButton>
            <IconButton aria-label="Move down" onClick={() => props.onMove(1)}><ArrowDownwardIcon /></IconButton>
            <IconButton aria-label="Delete block" color="error" onClick={props.onDelete}><DeleteIcon /></IconButton>
          </Stack>
        </Stack>

        {block.type === "markdown" && (
          <TextField label="Markdown" multiline minRows={3} value={block.text ?? ""} onChange={(e) => set({ text: e.target.value })} />
        )}

        {block.type === "image" && (
          <Stack spacing={2}>
            {block.image && <img src={makeCDNLink(block.image)} alt={block.alt ?? ""} style={{ maxWidth: 300 }} />}
            <FileUploadButton
              variant="outlined"
              text={block.image ? "Replace image" : "Upload image"}
              accept="image/*"
              onUpload={(id) => set({ image: id })}
            />
            <TextField label="Image URL or uploaded file ID" value={block.image ?? ""} onChange={(e) => set({ image: e.target.value })} />
            <TextField label="Alt text" value={block.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} />
          </Stack>
        )}

        {block.type === "question" && (
          <Stack spacing={2}>
            <TextField label="Question" value={block.label ?? ""} onChange={(e) => set({ label: e.target.value })} />
            <TextField
              select
              label="Answer type"
              value={block.questionType ?? "short"}
              onChange={(e) => set({ questionType: e.target.value as ReservationBlock["questionType"] })}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="short">Short answer</MenuItem>
              <MenuItem value="long">Long answer</MenuItem>
              <MenuItem value="single">Multiple choice (pick one)</MenuItem>
              <MenuItem value="multi">Multiple answer (pick any)</MenuItem>
            </TextField>
            <FormControlLabel
              label="Required"
              control={<Checkbox checked={!!block.required} onChange={(e) => set({ required: e.target.checked })} />}
            />
            {(block.questionType === "single" || block.questionType === "multi") && (
              <TextField
                label="Options"
                multiline
                minRows={3}
                helperText="One per line."
                value={(block.options ?? []).join("\n")}
                onChange={(e) => set({ options: e.target.value.split("\n") })}
                onBlur={() => set({ options: (block.options ?? []).map((o) => o.trim()).filter((o) => o !== "") })}
              />
            )}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

/** Lets managers edit the text, images and questions shown beside the reservation calendar */
export default function ReservationFormEditor(props: { equipmentID: number; reservationForm?: string; reservationLeadDays?: number; reservationAutoApprove?: boolean }) {
  const [blocks, setBlocks] = useState<ReservationBlock[]>(() => parseReservationBlocks(props.reservationForm));
  const [leadDays, setLeadDays] = useState(String(props.reservationLeadDays ?? 3));
  const [autoApprove, setAutoApprove] = useState(props.reservationAutoApprove ?? false);
  const [save, { loading }] = useMutation(SET_EQUIPMENT_RESERVATION_FORM, {
    refetchQueries: [{ query: GET_EQUIPMENT_BY_ID, variables: { id: props.equipmentID } }],
  });

  useEffect(() => {
    setBlocks(parseReservationBlocks(props.reservationForm));
  }, [props.reservationForm]);

  useEffect(() => {
    setLeadDays(String(props.reservationLeadDays ?? 3));
  }, [props.reservationLeadDays]);

  useEffect(() => {
    setAutoApprove(props.reservationAutoApprove ?? false);
  }, [props.reservationAutoApprove]);

  const add = (block: Omit<ReservationBlock, "id">) => setBlocks((b) => [...b, { ...block, id: newId() }]);

  const move = (index: number, direction: -1 | 1) => setBlocks((b) => {
    const target = index + direction;
    if (target < 0 || target >= b.length) {
      return b;
    }
    const copy = b.slice();
    [copy[index], copy[target]] = [copy[target], copy[index]];
    return copy;
  });

  async function handleSave() {
    const days = Number(leadDays);
    if (leadDays.trim() === "" || !Number.isInteger(days) || days < 0 || days > 365) {
      toast.error("Advance notice must be a whole number of days from 0 to 365");
      return;
    }
    try {
      await save({ variables: { id: props.equipmentID, blocks: JSON.stringify(blocks), leadDays: days, autoApprove } });
      toast.success("Reservation form saved");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle1">Reservation Form</Typography>
      <TextField
        label="Required advance notice (days)"
        type="number"
        helperText="Reservations must start at least this many days from now. Managers and admins are exempt."
        value={leadDays}
        onChange={(e) => setLeadDays(e.target.value)}
        slotProps={{ htmlInput: { min: 0, max: 365 } }}
        sx={{ maxWidth: 360 }}
      />
      <FormControlLabel
        control={<Checkbox checked={autoApprove} onChange={(e) => setAutoApprove(e.target.checked)} />}
        label="Auto-approve reservations when they don't overlap another reservation and fall within open hours"
      />
      <Typography variant="body2">
        Shown beside the calendar when requesting a reservation, in this order. Questions can only be filled once a time is selected. Answers are included in the Slack notification.
      </Typography>
      {blocks.map((block, index) => (
        <BlockEditor
          key={block.id}
          block={block}
          onChange={(updated) => setBlocks((b) => b.map((x, i) => (i === index ? updated : x)))}
          onMove={(direction) => move(index, direction)}
          onDelete={() => setBlocks((b) => b.filter((_, i) => i !== index))}
        />
      ))}
      <Stack direction="row" spacing={1}>
        <Button variant="outlined" onClick={() => add({ type: "markdown", text: "" })}>Add text</Button>
        <Button variant="outlined" onClick={() => add({ type: "image" })}>Add image</Button>
        <Button variant="outlined" onClick={() => add({ type: "question", questionType: "short", label: "" })}>Add question</Button>
      </Stack>
      <Button variant="contained" startIcon={<SaveIcon />} loading={loading} onClick={handleSave} sx={{ alignSelf: "flex-start" }}>
        Save Reservation Form
      </Button>
    </Stack>
  );
}
