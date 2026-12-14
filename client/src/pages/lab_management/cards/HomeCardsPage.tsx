import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, IconButton, Stack, Switch,
  TextField, Typography,
} from "@mui/material";
import CreateIcon from "@mui/icons-material/Create";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SaveIcon from "@mui/icons-material/Save";
import { toast } from "react-toastify";
import RequestWrapper from "../../../common/RequestWrapper";
import FileUploadButton from "../../../common/FileUploadButton";
import { useBranding, useSetBranding } from "../../../common/BrandingProvider";
import { useMakeTheme } from "../../../common/MakeThemeProvider";
import { UPDATE_SITE_BRANDING } from "../../../queries/brandingQueries";
import { SiteBranding } from "../../../types/site_settings/SiteBranding";
import {
  CREATE_HOME_CARD, DELETE_HOME_CARD, formatCardDate, GET_HOME_CARDS, HomeCard, HomeCardInput, MAX_HOME_CARDS,
  UPDATE_HOME_CARD,
} from "../../../queries/homeCardQueries";
import HomeCardView from "../../both/homepage/HomeCardView";

const EMPTY: HomeCardInput = { title: "", description: "", imageUrl: "", linkUrl: "", date: "" };

function normalizeUrl(url: string) {
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//.test(trimmed) ? trimmed : "https://" + trimmed;
}

export default function HomeCardsPage() {
  const makeTheme = useMakeTheme();
  const branding = useBranding();
  const setBranding = useSetBranding();

  const cardsResult = useQuery(GET_HOME_CARDS);
  const [updateBranding, brandingMutation] = useMutation(UPDATE_SITE_BRANDING);
  const [createCard, createMutation] = useMutation(CREATE_HOME_CARD, { refetchQueries: [{ query: GET_HOME_CARDS }] });
  const [updateCard, updateMutation] = useMutation(UPDATE_HOME_CARD, { refetchQueries: [{ query: GET_HOME_CARDS }] });
  const [deleteCard] = useMutation(DELETE_HOME_CARD, { refetchQueries: [{ query: GET_HOME_CARDS }] });

  const [sectionTitle, setSectionTitle] = useState(branding.cardsTitle);
  const [editingId, setEditingId] = useState<string | null | undefined>(undefined); // null = new card
  const [draft, setDraft] = useState<HomeCardInput>(EMPTY);
  const [titleError, setTitleError] = useState(false);

  async function saveSection(updates: Partial<SiteBranding>) {
    try {
      const result = await updateBranding({ variables: { branding: updates } });
      const saved = (result.data as { updateSiteBranding?: SiteBranding } | null | undefined)?.updateSiteBranding;
      if (saved) setBranding(saved);
      toast.success("Section settings saved!");
    } catch (e) {
      toast.error(`Failed to save: ${e}`);
    }
  }

  function openEditor(card?: HomeCard) {
    setTitleError(false);
    setEditingId(card ? card.id : null);
    setDraft(card ? { title: card.title, description: card.description, imageUrl: card.imageUrl ?? "", linkUrl: card.linkUrl ?? "", date: card.date ?? "" } : EMPTY);
  }

  async function handleSave() {
    if (!draft.title.trim()) {
      setTitleError(true);
      return;
    }
    try {
      if (editingId === null) {
        await createCard({ variables: { input: draft } });
      } else {
        await updateCard({ variables: { id: editingId, input: draft } });
      }
      setEditingId(undefined);
    } catch (e) {
      toast.error(`Failed to save card: ${e}`);
    }
  }

  async function handleDelete(card: HomeCard) {
    if (!window.confirm(`Delete "${card.title}"? This cannot be undone.`)) return;
    try {
      await deleteCard({ variables: { id: card.id } });
    } catch (e) {
      toast.error(`Failed to delete card: ${e}`);
    }
  }

  const cards: HomeCard[] = cardsResult.data?.getHomeCards ?? [];

  return (
    <RequestWrapper loading={cardsResult.loading} error={cardsResult.error}>
      <>
      <Stack padding="25px" spacing={2}>
        <title>{`Manage Cards | ${makeTheme.title}`}</title>
        <Typography variant="h4">Home Page Cards</Typography>
        <Typography color="text.secondary">
          Cards for news, blog posts and links. The {MAX_HOME_CARDS} newest are shown on the home page and the
          cards display page (/display/cards). Cards with a date are ordered newest first.
        </Typography>

        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
          <TextField
            label="Section name"
            size="small"
            value={sectionTitle}
            onChange={(e) => setSectionTitle(e.target.value)}
          />
          <Button
            variant="outlined"
            disabled={brandingMutation.loading || sectionTitle.trim() === branding.cardsTitle}
            onClick={() => saveSection({ cardsTitle: sectionTitle.trim() || "News & Links" })}
          >
            Rename
          </Button>
          <FormControlLabel
            control={
              <Switch
                checked={branding.cardsHidden !== "true"}
                onChange={(e) => saveSection({ cardsHidden: e.target.checked ? "false" : "true" })}
              />
            }
            label="Show section on home page"
          />
        </Stack>

        <Button variant="outlined" startIcon={<CreateIcon />} onClick={() => openEditor()} sx={{ alignSelf: "flex-start" }}>
          New card
        </Button>

        <Stack divider={<Divider flexItem />}>
          {cards.map((card, i) => (
            <Stack key={card.id} direction="row" alignItems="center" spacing={1} padding="6px 0">
              <IconButton onClick={() => openEditor(card)}>
                <CreateIcon />
              </IconButton>
              <Stack flexGrow={1}>
                <Typography fontWeight={500}>{card.title}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {[card.date ? formatCardDate(card.date) : "", i >= MAX_HOME_CARDS ? "Not shown (over the limit)" : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </Typography>
              </Stack>
              <IconButton color="error" onClick={() => handleDelete(card)}>
                <DeleteOutlineIcon />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      </Stack>

      <Dialog open={editingId !== undefined} onClose={() => setEditingId(undefined)} maxWidth="md" fullWidth>
        <DialogTitle>{editingId === null ? "New card" : "Edit card"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} paddingTop="8px">
            <TextField
              label="Title"
              required
              value={draft.title}
              error={titleError}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
            <TextField
              label="Text"
              multiline
              minRows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
            <TextField
              label="Date (optional)"
              type="date"
              value={draft.date ?? ""}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              label="Link URL (optional)"
              helperText="Clicking the card opens this link. If you leave out 'http://' or 'https://', we'll assume 'https://'."
              value={draft.linkUrl ?? ""}
              onChange={(e) => setDraft({ ...draft, linkUrl: e.target.value })}
              onBlur={(e) => setDraft({ ...draft, linkUrl: normalizeUrl(e.target.value) })}
            />
            <Stack direction="row" spacing={2} alignItems="center">
              <FileUploadButton
                variant="contained"
                color="info"
                text="Upload image" cropAspect={4 / 3} displayWidth={400}
                accept="image/*"
                onUpload={(name: string) => setDraft({ ...draft, imageUrl: name })}
              />
              {draft.imageUrl ? (
                <Button color="error" onClick={() => setDraft({ ...draft, imageUrl: "" })}>
                  Remove image
                </Button>
              ) : null}
            </Stack>
            <Stack alignItems="center">
              <HomeCardView card={{ ...draft, linkUrl: undefined }} />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingId(undefined)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            loading={createMutation.loading || updateMutation.loading}
            onClick={handleSave}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      </>
    </RequestWrapper>
  );
}
