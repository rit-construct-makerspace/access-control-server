import { useMutation, useQuery } from "@apollo/client/react";
import { Alert, Button, Chip, Divider, MenuItem, Select, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import SendIcon from "@mui/icons-material/Send";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import FileUploadButton from "../../common/FileUploadButton";
import { useDebounce } from "../../common/useDebounce";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import { GET_EMAIL_TEMPLATES, PREVIEW_EMAIL_TEMPLATE, RESET_EMAIL_TEMPLATE, SEND_TEST_EMAIL_TEMPLATE, UPDATE_EMAIL_TEMPLATE } from "../../queries/emailTemplateQueries";

interface EmailTemplate {
  key: string;
  name: string;
  description: string;
  variables: { name: string, description: string, example: string }[];
  subject: string;
  body: string;
  defaultSubject: string;
  defaultBody: string;
  customized: boolean;
}

export default function EmailTemplatesPage() {
  const makeTheme = useMakeTheme();
  const templatesResult = useQuery<{ getEmailTemplates: EmailTemplate[] }>(GET_EMAIL_TEMPLATES);
  const templates = templatesResult.data?.getEmailTemplates ?? [];

  const [selectedKey, setSelectedKey] = useState<string>("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  const refetch = { refetchQueries: [{ query: GET_EMAIL_TEMPLATES }], awaitRefetchQueries: true };
  const [updateTemplate, updateResult] = useMutation(UPDATE_EMAIL_TEMPLATE, refetch);
  const [resetTemplate, resetResult] = useMutation(RESET_EMAIL_TEMPLATE, refetch);

  const [sendTest, sendTestResult] = useMutation(SEND_TEST_EMAIL_TEMPLATE, {
    onCompleted: () => toast.success("Test email sent to your address"),
    onError: (e) => toast.error(e.message),
  });

  const selected = templates.find((t) => t.key === selectedKey);

  // Load a template into the editor when it is first shown, selected, or saved/reset on the server
  const loaded = useRef<string>("");
  useEffect(() => {
    const target = selected ?? templates[0];
    if (!target) return;
    const signature = `${target.key}|${target.subject}|${target.body}`;
    if (loaded.current === signature) return;
    loaded.current = signature;
    setSelectedKey(target.key);
    setSubject(target.subject);
    setBody(target.body);
  }, [templates, selected]);

  const debouncedSubject = useDebounce(subject, 500);
  const debouncedBody = useDebounce(body, 500);
  const preview = useQuery<{ previewEmailTemplate: { subject: string, html: string } }>(PREVIEW_EMAIL_TEMPLATE, {
    variables: { key: selectedKey, subject: debouncedSubject, body: debouncedBody },
    skip: selectedKey === "",
    fetchPolicy: "network-only",
  });

  function insertAtCursor(text: string) {
    const el = bodyRef.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + text + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  }

  async function handleSave() {
    try {
      await updateTemplate({ variables: { key: selectedKey, subject, body } });
      toast.success("Email template saved!");
    } catch (e) {
      toast.error(`Failed to save email template: ${e}`);
    }
  }

  async function handleReset() {
    if (!window.confirm("Discard your changes to this email and go back to the default?")) return;
    try {
      await resetTemplate({ variables: { key: selectedKey } });
      loaded.current = "";
      toast.success("Email template reset to default!");
    } catch (e) {
      toast.error(`Failed to reset email template: ${e}`);
    }
  }

  const dirty = selected !== undefined && (selected.subject !== subject || selected.body !== body);

  return (
    <Stack padding={"10px 15px"} spacing={2} width={"80%"} alignSelf={"center"}>
      <title>{`Email Templates | ${makeTheme.title}`}</title>
      <Stack direction={"row"} justifyContent={"space-between"} alignItems={"center"}>
        <Typography variant="h4">Email Templates</Typography>
        <Stack direction={"row"} spacing={1}>
          <Button
            variant="contained"
            color="error"
            startIcon={<RestartAltIcon />}
            disabled={resetResult.loading || !selected?.customized}
            onClick={handleReset}
          >
            Reset to Default
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            disabled={updateResult.loading || !dirty}
            onClick={handleSave}
          >
            Save
          </Button>
        </Stack>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        These emails are sent automatically to users. Write the body in Markdown (including images) and use variables like
        {" {{reason}} "}that are filled in for each email. Changes apply to every email sent after saving.
      </Typography>

      <Select
        value={selectedKey}
        onChange={(e) => {
          if (dirty && !window.confirm("Discard unsaved changes to this email?")) return;
          setSelectedKey(e.target.value);
          const next = templates.find((t) => t.key === e.target.value);
          if (next) {
            loaded.current = `${next.key}|${next.subject}|${next.body}`;
            setSubject(next.subject);
            setBody(next.body);
          }
        }}
        displayEmpty
      >
        {templates.map((t) => <MenuItem key={t.key} value={t.key}>{t.name}{t.customized ? " (edited)" : ""}</MenuItem>)}
      </Select>

      {selected && <>
        <Typography variant="body2" color="text.secondary">{selected.description}</Typography>
        <Divider />
        <Stack direction={{ xs: "column", md: "row" }} spacing={3} alignItems="flex-start">
          <Stack spacing={2} flex={1} width="100%">
            <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} fullWidth />
            <Stack spacing={1}>
              <Typography variant="subtitle2">Variables (click to insert)</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {selected.variables.map((v) => (
                  <Tooltip key={v.name} title={`${v.description}. Example: ${v.example}`}>
                    <Chip label={`{{${v.name}}}`} onClick={() => insertAtCursor(`{{${v.name}}}`)} />
                  </Tooltip>
                ))}
              </Stack>
            </Stack>
            <TextField
              label="Body (Markdown)"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              multiline
              minRows={14}
              fullWidth
              inputRef={bodyRef}
              slotProps={{ htmlInput: { style: { fontFamily: "monospace" } } }}
            />
            {/!\[\s*\]\(/.test(body) && <Alert severity="warning">An image has no alt text. Add a short description between the brackets, e.g. ![Shop logo](...), so screen readers and blocked images still make sense.</Alert>}
            <FileUploadButton
              text="Upload and insert image"
              variant="outlined"
              accept="image/*"
              endpoint="/api/uploads/web-content"
              onUpload={(id) => insertAtCursor(`![image](${import.meta.env.VITE_ORIGIN || window.location.origin}/api/uploads/${id})`)}
            />
          </Stack>
          <Stack spacing={1} flex={1} width="100%">
            <Typography variant="subtitle2">Preview (with example values)</Typography>
            {preview.error
              ? <Alert severity="error">{preview.error.message}</Alert>
              : <>
                <Typography variant="body2"><b>Subject:</b> {preview.data?.previewEmailTemplate.subject}</Typography>
                <iframe
                  title="Email preview"
                  sandbox=""
                  srcDoc={preview.data?.previewEmailTemplate.html ?? ""}
                  style={{ width: "100%", height: 500, border: "1px solid #888", background: "white" }}
                />
                <Button variant="outlined" startIcon={<SendIcon />} disabled={sendTestResult.loading || preview.error !== undefined} onClick={() => sendTest({ variables: { key: selectedKey, subject, body } })} sx={{ alignSelf: "flex-start" }}>Send test email to me</Button>
              </>}
          </Stack>
        </Stack>
      </>}
    </Stack>
  );
}
