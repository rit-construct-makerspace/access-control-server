import { IconButton, Stack, Tooltip } from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { MouseEvent } from "react";

interface ReorderButtonsProps {
  index: number;
  count: number;
  disabled?: boolean;
  onMove: (fromIndex: number, toIndex: number) => void;
}

/**
 * Move up / move down buttons for an item in an ordered list
 */
export default function ReorderButtons({ index, count, disabled, onMove }: ReorderButtonsProps) {
  const move = (e: MouseEvent, toIndex: number) => {
    // Usually rendered inside clickable cards
    e.stopPropagation();
    onMove(index, toIndex);
  };

  return (
    <Stack direction="row" onClick={(e) => e.stopPropagation()}>
      <Tooltip title="Move up">
        <span>
          <IconButton aria-label="Move up" size="small" disabled={disabled || index <= 0} onClick={(e) => move(e, index - 1)}>
            <ArrowUpwardIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Move down">
        <span>
          <IconButton aria-label="Move down" size="small" disabled={disabled || index >= count - 1} onClick={(e) => move(e, index + 1)}>
            <ArrowDownwardIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}

/**
 * Return a copy of the list with the item at fromIndex moved to toIndex
 */
export function moveItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, item);
  return copy;
}
