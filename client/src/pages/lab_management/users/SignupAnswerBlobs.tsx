import { useQuery } from "@apollo/client/react";
import { Grid } from "@mui/material";
import InfoBlob from "./InfoBlob";
import { GET_SIGNUP_FORM } from "../../../queries/signupFormQueries";
import { SignupBlock } from "../../../types/site_settings/SignupForm";

const LEGACY_COLUMNS = ["college", "expectedGraduation"];

interface Props {
  user: any;
  /** wrap each blob in a grid cell (for grid layouts) */
  grid?: boolean;
}

/** Shows a user's answers to the configurable sign-up questions, labelled by the current form */
export default function SignupAnswerBlobs({ user, grid }: Props) {
  const { data } = useQuery<any>(GET_SIGNUP_FORM);
  const blocks: SignupBlock[] = data?.getSignupForm ?? [];
  const answers: Record<string, string> = user.signupAnswers ?? {};

  const items = blocks
    .filter((b) => b.type === "question" && b.questionType !== "checkbox" && !b.isPronouns && !b.isPreferredName)
    .map((b) => ({
      id: b.id,
      label: b.label ?? b.id,
      // Users who signed up before answers were stored keep their profile columns
      value: answers[b.id] ?? (LEGACY_COLUMNS.includes(b.id) ? user[b.id] : "") ?? "",
    }))
    .filter((i) => i.value !== "");

  return (
    <>
      {items.map((i) =>
        grid
          ? <Grid key={i.id} minWidth="155px"><InfoBlob label={i.label} value={i.value} /></Grid>
          : <InfoBlob key={i.id} label={i.label} value={i.value} />
      )}
    </>
  );
}
