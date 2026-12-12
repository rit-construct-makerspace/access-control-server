import { MULTI_ANSWER_TYPES, PICTURE_TYPES, QuizItem, QuizItemType } from "../../../types/Quiz";
import { Box, Card, MenuItem, Select, Typography } from "@mui/material";
import Option from "./Option";
import Markdown from "react-markdown";

const styles = {
  strongerBolds: {
    '& p': {
      fontWeight: 400
    },
    '& strong': {
      fontWeight: 900
    }
  }
};

interface QuestionProps {
  selectedOptionIDs: string[];
  quizItem: QuizItem;
  onClick: (optionID: string) => void;
  disabled: boolean;
}

export default function Question({
  selectedOptionIDs,
  quizItem,
  onClick,
  disabled
}: QuestionProps) {
  return (
    <Card elevation={2} sx={{ p: 2 }}>
      <Typography sx={{ fontWeight: 500, mb: 1, ...styles.strongerBolds }}>
        <Markdown
          components={{
            a({ children, ...props }) {
              return <a target="_blank" rel="noopener noreferrer"{...props}>{children}</a>;
            },
          }}
        >{MULTI_ANSWER_TYPES.includes(quizItem.type) && !quizItem.ungraded
          ? quizItem.text + ` (Please select ${quizItem?.correctAnswers} choices.)`
          : quizItem.text}</Markdown>
      </Typography>
      {quizItem.type === QuizItemType.Dropdown ? (
        <Select
          fullWidth
          size="small"
          displayEmpty
          disabled={disabled}
          value={selectedOptionIDs[0] ?? ""}
          onChange={(e) => onClick(e.target.value)}
        >
          <MenuItem value="" disabled>
            Select an answer
          </MenuItem>
          {quizItem.options?.map((o) => (
            <MenuItem key={o.id} value={o.id}>
              {o.text}
            </MenuItem>
          ))}
        </Select>
      ) : PICTURE_TYPES.includes(quizItem.type) ? (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          {quizItem.options?.map((o) => (
            <Option
              key={o.id}
              type={quizItem.type}
              text={o.text}
              selected={selectedOptionIDs.includes(o.id)}
              onClick={() => onClick(o.id)}
              disabled={disabled}
            />
          ))}
        </Box>
      ) : (
        quizItem.options?.map((o) => (
          <Option
            key={o.id}
            type={quizItem.type}
            text={o.text}
            selected={selectedOptionIDs.includes(o.id)}
            onClick={() => onClick(o.id)}
            disabled={disabled}
          />
        ))
      )}
    </Card>
  );
}
