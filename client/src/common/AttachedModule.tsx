import { IconButton, Stack, Typography } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CloseIcon from "@mui/icons-material/Close";
import { useParams } from "react-router-dom";
import { ObjectSummary } from "../types/Common";
import ReorderButtons from "./ReorderButtons";

interface AttachedModuleProps {
  module: ObjectSummary;
  onRemove: () => void;
  reorder?: { index: number; count: number; onMove: (fromIndex: number, toIndex: number) => void };
}

export default function AttachedModule({
  module,
  onRemove,
  reorder,
}: AttachedModuleProps) {
  const { makerspaceID } = useParams<{ makerspaceID: string }>();

  return (
    <Stack
      direction="row"
      alignItems="center"
      sx={{ ":last-child": { mb: 2 } }}
    >
      <Typography sx={{ flex: 1 }}>{module.name}</Typography>
      {reorder ? <ReorderButtons index={reorder.index} count={reorder.count} onMove={reorder.onMove} /> : null}
      <IconButton
        aria-label="View module"
        onClick={() => window.open(`/app/makerspace/${makerspaceID}/training/${module.id}`)}
      >
        <OpenInNewIcon />
      </IconButton>
      <IconButton aria-label="Detach module" onClick={onRemove}>
        <CloseIcon />
      </IconButton>
    </Stack>
  );
}
