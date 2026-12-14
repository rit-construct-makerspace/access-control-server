import { useMutation, useQuery } from "@apollo/client/react";
import {
  Button, Card, Checkbox, Divider, FormControlLabel, IconButton, MenuItem, Stack, TextField, Typography
} from "@mui/material";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import DeleteIcon from "@mui/icons-material/Delete";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import RequestWrapper from "../../common/RequestWrapper";
import FileUploadButton from "../../common/FileUploadButton";
import { makeCDNLink } from "../../common/ImageFinder";
import { GET_SIGNUP_FORM, RESET_SIGNUP_FORM, UPDATE_SIGNUP_FORM } from "../../queries/signupFormQueries";
import { SignupBlock } from "../../types/site_settings/SignupForm";

const lines = (value: string) => value.split("\n").map((l) => l.trim()).filter((l) => l !== "");

function newId() {
  return "b" + Math.random().toString(36).slice(2, 8);
}

function BlockEditor(props: {
  block: SignupBlock;
  onChange: (block: SignupBlock) => void;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { block, onChange } = props;
  const set = (updates: Partial<SignupBlock>) => onChange({ ...block, ...updates });

  return (
    <Card variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="subtitle1" fontWeight="bold">
            {block.type === "markdown" ? "Text" : block.type === "image" ? "Image" : block.type === "name" ? "Full name" : "Question"}
          </Typography>
          <Stack direction="row">
            <IconButton aria-label="Move up" onClick={() => props.onMove(-1)}><ArrowUpwardIcon /></IconButton>
            <IconButton aria-label="Move down" onClick={() => props.onMove(1)}><ArrowDownwardIcon /></IconButton>
            {block.type !== "name" && <IconButton aria-label="Delete block" color="error" onClick={props.onDelete}><DeleteIcon /></IconButton>}
          </Stack>
        </Stack>

        {block.type === "markdown" && (
          <TextField
            label="Markdown"
            helperText="Use {{title}} to insert the site name. **Bold** text is shown in the theme color on the sign-up page."
            multiline
            minRows={3}
            value={block.text ?? ""}
            onChange={(e) => set({ text: e.target.value })}
          />
        )}

        {block.type === "name" && (<Typography variant="body2">The user's full name from SSO, shown read-only. It can be moved but not removed.</Typography>)}

        {block.type === "image" && (
          <Stack spacing={2}>
            {block.image && <img src={makeCDNLink(block.image)} alt={block.alt ?? ""} style={{ maxWidth: 300 }} />}
            <FileUploadButton
              variant="outlined"
              text={block.image ? "Replace image" : "Upload image"}
              accept="image/*"
              onUpload={(id) => set({ image: id })}
            />
            <TextField
              label="Image URL or uploaded file ID"
              value={block.image ?? ""}
              onChange={(e) => set({ image: e.target.value })}
            />
            <TextField label="Alt text" value={block.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} />
          </Stack>
        )}

        {block.type === "question" && (
          <Stack spacing={2}>
            <TextField label="Question" helperText={block.questionType === "checkbox" ? "Links work here, e.g. I agree to the [policies](https://example.edu/policies)" : undefined} value={block.label ?? ""} onChange={(e) => set({ label: e.target.value })} />
            <Stack direction="row" spacing={2}>
              <TextField
                select
                label="Answer type"
                value={block.questionType ?? "text"}
                onChange={(e) => set({ questionType: e.target.value as SignupBlock["questionType"] })}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value="text">Short text</MenuItem>
                <MenuItem value="select">Dropdown</MenuItem>
                <MenuItem value="checkbox">Checkbox (agreement)</MenuItem>
              </TextField>
            </Stack>
            <FormControlLabel
              label="Required"
              control={<Checkbox checked={!!block.required} onChange={(e) => set({ required: e.target.checked })} />}
            />
            <FormControlLabel
              label="Use answer as the user's pronouns"
              control={<Checkbox checked={!!block.isPronouns} onChange={(e) => set({ isPronouns: e.target.checked })} />}
            />
            <FormControlLabel
              label="Use answer as the user's preferred name (shown on the staff on shift page)"
              control={<Checkbox checked={!!block.isPreferredName} onChange={(e) => set({ isPreferredName: e.target.checked })} />}
            />

            {block.questionType === "select" && (
              <>
                <FormControlLabel
                  label="Use upcoming graduation semesters as the options"
                  control={<Checkbox checked={!!block.graduationOptions} onChange={(e) => set({ graduationOptions: e.target.checked })} />}
                />
                {!block.graduationOptions && (
                  <TextField
                    label="Options"
                    multiline
                    minRows={3}
                    helperText="One per line. Use value|Label to store something different from what is shown."
                    value={(block.options ?? []).join("\n")}
                    onChange={(e) => set({ options: e.target.value.split("\n") })}
                    onBlur={() => set({ options: lines((block.options ?? []).join("\n")) })}
                  />
                )}
              </>
            )}

            {(block.questionType ?? "text") === "text" && (
              <TextField
                label="Quick-fill suggestions"
                multiline
                minRows={2}
                helperText="One per line. Shown as buttons that fill in the answer."
                value={(block.suggestions ?? []).join("\n")}
                onChange={(e) => set({ suggestions: e.target.value.split("\n") })}
                onBlur={() => set({ suggestions: lines((block.suggestions ?? []).join("\n")) })}
              />
            )}

            <TextField
              label="Hide for usernames matching (regex)"
              helperText="Optional. For example ^[a-z]+$ hides this question for usernames with no digits."
              value={block.hideForUsernameRegex ?? ""}
              onChange={(e) => set({ hideForUsernameRegex: e.target.value || undefined })}
            />
            {block.hideForUsernameRegex && (
              <TextField
                label="Answer recorded when hidden"
                value={block.hiddenValue ?? ""}
                onChange={(e) => set({ hiddenValue: e.target.value || undefined })}
              />
            )}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

export default function SignupFormPage() {
  const makeTheme = useMakeTheme();
  const navigate = useNavigate();
  const formResult = useQuery<{ getSignupForm: SignupBlock[] }>(GET_SIGNUP_FORM, { fetchPolicy: "network-only" });
  const [updateSignupForm, updateResult] = useMutation<{ updateSignupForm: SignupBlock[] }>(UPDATE_SIGNUP_FORM);
  const [resetSignupForm, resetResult] = useMutation<{ resetSignupForm: SignupBlock[] }>(RESET_SIGNUP_FORM);

  const [blocks, setBlocks] = useState<SignupBlock[]>([]);

  useEffect(() => {
    if (formResult.data) {
      setBlocks(formResult.data.getSignupForm);
    }
  }, [formResult.data]);

  const add = (block: Omit<SignupBlock, "id">) => setBlocks((b) => [...b, { ...block, id: newId() }]);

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
    try {
      const result = await updateSignupForm({ variables: { blocks } });
      if (result.data) {
        setBlocks(result.data.updateSignupForm);
      }
      toast.success("Sign-up form saved", { position: "bottom-left" });
    } catch (e) {
      toast.error((e as Error).message, { position: "bottom-left" });
    }
  }

  async function handleReset() {
    if (!window.confirm("Reset the sign-up form to the default questions?")) {
      return;
    }
    try {
      const result = await resetSignupForm();
      if (result.data) {
        setBlocks(result.data.resetSignupForm);
      }
      toast.success("Sign-up form reset", { position: "bottom-left" });
    } catch (e) {
      toast.error((e as Error).message, { position: "bottom-left" });
    }
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 800, mx: "auto", p: 3 }}>
      <title>{`Sign-up Form | ${makeTheme.title}`}</title>
      <Typography variant="h4">Sign-up Form</Typography>
      <Typography variant="body2">
        What new users are shown after their first login. Combine text, images and questions;
        one question can be used as the user's pronouns.
      </Typography>

      <RequestWrapper loading={formResult.loading} error={formResult.error} minHeight={100}>
        <Stack spacing={2}>
          {blocks.map((block, index) => (
            <BlockEditor
              key={block.id}
              block={block}
              onChange={(updated) => setBlocks((b) => b.map((x, i) => (i === index ? updated : x)))}
              onMove={(direction) => move(index, direction)}
              onDelete={() => setBlocks((b) => b.filter((_, i) => i !== index))}
            />
          ))}
        </Stack>
      </RequestWrapper>

      <Stack direction="row" spacing={1}>
        <Button variant="outlined" onClick={() => add({ type: "markdown", text: "" })}>Add text</Button>
        <Button variant="outlined" onClick={() => add({ type: "image" })}>Add image</Button>
        <Button variant="outlined" onClick={() => add({ type: "question", questionType: "text", label: "" })}>Add question</Button>
      </Stack>

      <Divider />

      <Stack direction="row" spacing={1}>
        <Button variant="contained" startIcon={<SaveIcon />} loading={updateResult.loading} onClick={handleSave}>Save</Button>
        <Button variant="outlined" onClick={() => navigate("/admin/signup-form/preview")}>Preview (saved version)</Button>
        <Button variant="outlined" color="error" startIcon={<RestartAltIcon />} loading={resetResult.loading} onClick={handleReset}>Reset to default</Button>
      </Stack>
    </Stack>
  );
}
