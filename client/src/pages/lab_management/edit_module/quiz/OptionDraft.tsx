import { ChangeEventHandler } from "react";
import { IconButton, Stack, TextField } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import { Option, PICTURE_TYPES, QuizItemType } from "../../../../types/Quiz";
import FileUploadButton from "../../../../common/FileUploadButton";
import { uploadedFileLink } from "../../../../common/ImageFinder.js";

interface OptionDraftProps {
  questionType: QuizItemType;
  ungraded?: boolean;
  option: Option;
  onRemove: () => void;
  onTextChange: ChangeEventHandler<HTMLInputElement>;
  onToggleCorrect: () => void;
}

function getCorrectIcon(questionType: QuizItemType, correct: boolean) {
  if (questionType === QuizItemType.Checkboxes || questionType === QuizItemType.PictureCheckboxes) {
    return correct ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />;
  }

  return correct ? <RadioButtonCheckedIcon /> : <RadioButtonUncheckedIcon />;
}

export default function OptionDraft({
  questionType,
  ungraded,
  option,
  onRemove,
  onTextChange,
  onToggleCorrect,
}: OptionDraftProps) {
  const isPicture = PICTURE_TYPES.includes(questionType);

  return (
    <Stack direction="row" alignItems="center">
      {!ungraded && (
        <IconButton size="small" onClick={onToggleCorrect}>
          {getCorrectIcon(questionType, option.correct)}
        </IconButton>
      )}

      {isPicture ? (
        <Stack direction="row" alignItems="center" spacing={2} sx={{ flex: 1, mx: 1 }}>
          <FileUploadButton
            color="info"
            variant="contained"
            text={option.text ? "Replace Image" : "Upload Image"} cropAspect={4 / 3} displayWidth={160}
            onUpload={(name: string) =>
              onTextChange({ target: { value: uploadedFileLink(name) } } as React.ChangeEvent<HTMLInputElement>)
            }
          />
          {option.text && <img src={option.text} alt="" style={{ height: 60, borderRadius: 4 }} />}
        </Stack>
      ) : (
        <TextField
          id="outlined-basic"
          fullWidth
          variant="standard"
          size="small"
          placeholder="Enter option text"
          value={option.text}
          onChange={onTextChange}
          sx={{ mx: 1 }}
        />
      )}
      <IconButton size="small" onClick={onRemove}>
        <CloseIcon />
      </IconButton>
    </Stack>
  );
}
