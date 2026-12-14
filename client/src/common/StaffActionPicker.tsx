import { Checkbox, FormControlLabel, FormGroup } from "@mui/material";
import { STAFF_ACTIONS, parseHiddenActions, serializeHiddenActions } from "./staffActions";

interface StaffActionPickerProps {
  value: string;
  onChange: (value: string) => void;
}

// Checked means the action is hidden
export default function StaffActionPicker({ value, onChange }: StaffActionPickerProps) {
  const hidden = new Set(parseHiddenActions(value));

  return (
    <FormGroup row>
      {
        STAFF_ACTIONS.map((action) => (
          <FormControlLabel
            key={action.key}
            label={action.label}
            control={
              <Checkbox
                checked={hidden.has(action.key)}
                onChange={(e) => {
                  const next = new Set(hidden);
                  if (e.target.checked) { next.add(action.key); } else { next.delete(action.key); }
                  onChange(serializeHiddenActions(next));
                }}
              />
            }
          />
        ))
      }
    </FormGroup>
  );
}
