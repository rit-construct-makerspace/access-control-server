import { memo } from "react";
import {
  Button,
  CardContent,
  FormControlLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import OptionDraft from "./OptionDraft";
import QuizItemDraft from "./QuizItemDraft";
import { v4 as uuidv4 } from "uuid";
import produce, { Draft } from "immer";
import { MULTI_ANSWER_TYPES, Option, QuizItem, QuizItemType, SINGLE_ANSWER_TYPES } from "../../../../types/Quiz";

function updateOptions(
  draft: Draft<Required<QuizItem>>,
  clickedOptionId: string
) {
  if (MULTI_ANSWER_TYPES.includes(draft.type)) {
    const clickedOptionIndex = draft.options.findIndex(
      (option) => option.id === clickedOptionId
    );

    draft.options[clickedOptionIndex].correct =
      !draft.options[clickedOptionIndex].correct;
  }

  if (SINGLE_ANSWER_TYPES.includes(draft.type)) {
    draft.options.forEach((o) => (o.correct = o.id === clickedOptionId));
  }
}

// When switching to a single-answer type, we need to make sure
// we aren't left with multiple correct options (there should only be one)
function adjustOptionsToQuestionType(draft: Draft<Required<QuizItem>>) {
  if (SINGLE_ANSWER_TYPES.includes(draft.type)) {
    const firstCorrectOptionIndex = draft.options.findIndex((o) => o.correct);

    draft.options.forEach(
      (option, index) => (option.correct = index === firstCorrectOptionIndex)
    );
  }
}

interface QuestionDraftProps {
  index: number;
  item: QuizItem;
  updateQuestion: (updatedQuestion: QuizItem) => void;
  removeQuestion: (itemId: string) => void;
  duplicateQuestion: (item: QuizItem) => void;
}


const QuestionDraft = memo(function QuestionDraft({
  index,
  item,
  updateQuestion,
  removeQuestion,
  duplicateQuestion,
}: QuestionDraftProps) {
  if (!item.options) {
    console.error("Tried to render question with undefined options");
    return null;
  }
  const question = item as Required<QuizItem>;

  return (
    <QuizItemDraft
      index={index}
      itemId={question.id}
      onRemove={removeQuestion}
      onDuplicate={() => duplicateQuestion(question)}
      extraActions={
        <Select
          value={question.type}
          size="small"
          sx={{ ml: "auto", mr: 1, width: 200 }}
          onChange={(e) => {
            const updatedQuestion = produce(question, (draft) => {
              draft.type = e.target.value as QuizItemType;
              adjustOptionsToQuestionType(draft);
            });

            updateQuestion(updatedQuestion);
          }}
        >
          <MenuItem value={QuizItemType.MultipleChoice}>
            Multiple choice
          </MenuItem>
          <MenuItem value={QuizItemType.Checkboxes}>Checkboxes</MenuItem>
          <MenuItem value={QuizItemType.PictureChoice}>Picture choice</MenuItem>
          <MenuItem value={QuizItemType.PictureCheckboxes}>Picture checkboxes</MenuItem>
          <MenuItem value={QuizItemType.Dropdown}>Drop-down list</MenuItem>
        </Select>
      }
    >
      <CardContent>
        <TextField
          id="outlined-basic"
          label="Question title"
          fullWidth
          variant="outlined"
          value={question.text}
          onChange={(e) =>
            updateQuestion({ ...question, text: e.target.value })
          }
        />
        <FormControlLabel
          sx={{ mt: 1 }}
          control={
            <Switch
              checked={!!question.ungraded}
              onChange={(e) =>
                updateQuestion({ ...question, ungraded: e.target.checked })
              }
            />
          }
          label="Non-graded (collect answers only, not counted in the grade)"
        />
      </CardContent>

      <Stack spacing={1} px={1}>
        {question.options.map((option) => (
          <OptionDraft
            key={option.id}
            questionType={question.type}
            ungraded={!!question.ungraded}
            option={option}
            onRemove={() => {
              const updatedQuestion = produce(question, (draft) => {
                const i = draft.options.findIndex((o) => o.id === option.id);
                draft.options.splice(i, 1);
              });

              updateQuestion(updatedQuestion);
            }}
            onTextChange={(e) => {
              const updatedQuestion = produce(question, (draft) => {
                const i = draft.options.findIndex((o) => o.id === option.id);
                draft.options[i].text = e.target.value;
              });

              updateQuestion(updatedQuestion);
            }}
            onToggleCorrect={() => {
              const updatedQuestion = produce(question, (draft) => {
                updateOptions(draft, option.id);
              });

              updateQuestion(updatedQuestion);
            }}
          />
        ))}

        <Button
          sx={{ mx: 1 }}
          onClick={() => {
            const newOption: Option = {
              id: uuidv4(),
              text: "",
              correct: false,
            };

            const updatedQuestion = produce(question, (draft) => {
              draft.options.push(newOption);
            });

            updateQuestion(updatedQuestion);
          }}
        >
          + Add option
        </Button>

        <Stack spacing={1} px={1}>
            <TextField
              id="outlined-basic"
              label="Hint"
              fullWidth
              variant="outlined"
              value={question.hint}
              onChange={(e) =>
                updateQuestion({ ...question, hint: e.target.value })
              }
            />
            <TextField
              id="outlined-basic"
              label="Affirmation"
              fullWidth
              variant="outlined"
              value={question.affirmation}
              onChange={(e) =>
                updateQuestion({ ...question, affirmation: e.target.value })
              }
            />
        </Stack>


      </Stack>
    </QuizItemDraft>
  );
});

export default QuestionDraft;