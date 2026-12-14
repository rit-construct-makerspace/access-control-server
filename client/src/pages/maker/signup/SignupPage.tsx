import { toast } from "react-toastify";
import { ReactNode, useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Alert,
  Typography,
  useTheme,
} from "@mui/material";
import {
  useCurrentUser,
} from "../../../common/CurrentUserProvider";
import styled from "styled-components";
import { useMutation, useQuery } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { GET_CURRENT_USER } from "../../../queries/userQueries";
import { GET_SIGNUP_FORM, SUBMIT_SIGNUP_FORM } from "../../../queries/signupFormQueries";
import { SignupBlock, graduationOptions, isHidden, parseOption } from "../../../types/site_settings/SignupForm";
import ThemedMarkdown from "../../../common/ThemedMarkdown";
import { makeCDNLink } from "../../../common/ImageFinder";
import RequestWrapper from "../../../common/RequestWrapper";
import { useMakeTheme } from "../../../common/MakeThemeProvider";

const StyledFakeTextField = styled.div`
  border-radius: 4px;
  border: 1px solid #c0c0c0;
  background-color: #efefef;
  padding: 16.5px 14px;
  flex: 1;
`;

/** `preview` lets an admin see the page as a new user would, without saving anything */
export default function SignupPage({ preview = false }: { preview?: boolean }) {
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const makeTheme = useMakeTheme();
  const theme = useTheme();

  const formResult = useQuery<{ getSignupForm: SignupBlock[] }>(GET_SIGNUP_FORM, { fetchPolicy: "network-only" });
  const [submitSignupForm, result] = useMutation(SUBMIT_SIGNUP_FORM);

  const [answers, setAnswers] = useState<Record<string, string>>({});

  const blocks = formResult.data?.getSignupForm ?? [];
  const setAnswer = (id: string, value: string) => setAnswers((a) => ({ ...a, [id]: value }));

  const handleSubmit = () => {
    if (preview) {
      toast.info("This is a preview, nothing was saved.", { position: "bottom-left" });
      return;
    }
    for (const block of blocks) {
      if (block.type !== "question" || !block.required || isHidden(block, currentUser.username)) {
        continue;
      }
      if (!answers[block.id]) {
        window.alert(block.questionType === "checkbox" ? `Please agree to: ${block.label}` : `Please answer: ${block.label}`);
        return;
      }
    }

    submitSignupForm({
      variables: { userID: currentUser.id, answers },
      refetchQueries: [{ query: GET_CURRENT_USER }],
    }).catch((e) => window.alert(e.message));
  };

  // Redirect to home page if setupComplete
  useEffect(() => {
    if (!preview && currentUser?.setupComplete) navigate("/");
  }, [currentUser, navigate, preview]);

  function renderBlock(block: SignupBlock) {
    if (block.type === "markdown") {
      return <ThemedMarkdown key={block.id} components={{ strong: ({ children }: { children?: ReactNode }) => <strong style={{ color: theme.palette.primary.main }}>{children}</strong> }}>{(block.text ?? "").replaceAll("{{title}}", makeTheme.title)}</ThemedMarkdown>;
    }

    if (block.type === "name") {
      return (
        <Stack key={block.id} spacing={0.5}>
          <Typography variant="caption" color="text.secondary">Full Name (Provided by SSO)</Typography>
          <StyledFakeTextField>{`${currentUser.firstName} ${currentUser.lastName}`}</StyledFakeTextField>
        </Stack>
      );
    }

    if (block.type === "image") {
      return <img key={block.id} src={makeCDNLink(block.image)} alt={block.alt ?? ""} style={{ maxWidth: "100%", alignSelf: "center" }} />;
    }

    if (isHidden(block, currentUser.username)) {
      return null;
    }

    const value = answers[block.id] ?? "";

    if (block.questionType === "checkbox") {
      return (
        <FormControlLabel
          key={block.id}
          label={block.label}
          control={<Checkbox checked={value === "true"} onChange={(e) => setAnswer(block.id, e.target.checked ? "true" : "")} />}
        />
      );
    }

    if (block.questionType === "select") {
      const options = block.graduationOptions
        ? graduationOptions().map((d) => ({ value: d, label: d }))
        : (block.options ?? []).map(parseOption);
      return (
        <TextField
          key={block.id}
          select
          label={block.label}
          required={block.required}
          value={value}
          onChange={(e) => setAnswer(block.id, e.target.value)}
        >
          {options.map((o) => (
            <MenuItem value={o.value} key={o.value}>{o.label}</MenuItem>
          ))}
        </TextField>
      );
    }

    return (
      <Stack key={block.id} spacing={1}>
        <TextField
          label={block.label}
          required={block.required}
          value={value}
          onChange={(e) => setAnswer(block.id, e.target.value)}
        />
        {(block.suggestions?.length ?? 0) > 0 && (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ pl: 3 }}>
            <Typography variant="body2" fontSize="13px">Quick fill:</Typography>
            {block.suggestions?.map((s) => (
              <Chip key={s} label={s} onClick={() => setAnswer(block.id, s)} />
            ))}
          </Stack>
        )}
      </Stack>
    );
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 715, mx: "auto", mt: 8, mb: 12 }}>
      <title>{`Signup | ${makeTheme.title}`}</title>
      {preview && <Alert severity="info">Preview of the sign-up page as new users see it. Nothing you enter here is saved.</Alert>}
      <RequestWrapper loading={formResult.loading} error={formResult.error} minHeight={100}>
        <Stack spacing={3}>
          {blocks.map(renderBlock)}
        </Stack>
      </RequestWrapper>

      <Button
        loading={result.loading}
        size="large"
        variant="contained"
        onClick={handleSubmit}
        disabled={formResult.loading || !!formResult.error}
        sx={{ alignSelf: "flex-end" }}
      >
        Start making!
      </Button>
    </Stack>
  );
}