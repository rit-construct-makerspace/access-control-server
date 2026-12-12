import { useQuery } from "@apollo/client/react";
import { Card, Chip, Divider, Grid, Stack, Typography } from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { toast } from "react-toastify";
import RequestWrapper2 from "../../common/RequestWrapper2";
import { siteBaseUrl, useBranding } from "../../common/BrandingProvider";
import { GET_MAKERSPACES } from "../../queries/makerspaceQueries";
import { buildAppUrl } from "../../common/appUrl";

interface DisplayPage {
  title: string;
  description: string;
  /** Route with an optional :makerspaceID placeholder */
  path: string;
  perMakerspace: boolean;
  internal?: boolean;
}

/** Every signage page under /display (keep in sync with AppRouter.tsx) */
const DISPLAY_PAGES: DisplayPage[] = [
  { title: "Announcements", path: "/display/announcements", perMakerspace: false, description: "Rotating site-wide announcements for lobby screens." },
  { title: "News & Link Cards", path: "/display/cards", perMakerspace: false, description: "Rotating news, blog and link cards from the home page." },
  { title: "Events", path: "/display/events", perMakerspace: false, description: "Upcoming events across the site." },
  { title: "Hours", path: "/display/hours/:makerspaceID", perMakerspace: true, description: "Opening hours for one makerspace." },
  { title: "Staff On Shift", path: "/display/onshift/:makerspaceID", perMakerspace: true, description: "Public: who is on shift right now in one makerspace, with picture, name, pronouns and tags." },
  { title: "Shift Overview (all makerspaces)", path: "/display/shifts", perMakerspace: false, internal: true, description: "Managers only: who is on shift, who starts in the next hour, and unfilled shifts across every makerspace you manage." },
  { title: "Shift Overview", path: "/display/shifts/:makerspaceID", perMakerspace: true, internal: true, description: "Managers only: the same shift overview for a single makerspace." },
];

function CopyLink({ url }: { url: string }) {
  async function copy() {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  }

  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ ":hover": { cursor: "pointer" } }} onClick={copy}>
      <Typography variant="body2" color="primary" sx={{ wordBreak: "break-all" }}>{url}</Typography>
      <ContentCopyIcon color="primary" fontSize="small" />
    </Stack>
  );
}

export default function DisplayPageLinks() {
  const branding = useBranding();
  const makerspacesResult = useQuery(GET_MAKERSPACES);
  const base = siteBaseUrl(branding.siteDomain);
  const basePath = import.meta.env.BASE_URL || "/app";

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} alignItems="baseline">
        <Typography variant="h4">Display Pages</Typography>
        <Typography color="text.secondary">Full-screen pages for signage. Click a link to copy it.</Typography>
      </Stack>
      <RequestWrapper2 result={makerspacesResult} render={(data) => {
        const makerspaces: { id: number, name: string }[] = data.makerspaces;

        return (
          <Grid container spacing={3}>
            {DISPLAY_PAGES.map((page) => (
              <Grid key={page.path}>
                <Card variant="outlined">
                  <Stack width="360px" padding="10px" spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="subtitle1" fontWeight="bold">{page.title}</Typography>
                      {page.internal && <Chip size="small" label="Internal" color="warning" />}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">{page.description}</Typography>
                    <Divider />
                    {page.perMakerspace
                      ? makerspaces.map((m) => (
                        <Stack key={m.id}>
                          <Typography variant="caption" color="text.secondary">{m.name}</Typography>
                          <CopyLink url={buildAppUrl(base, basePath, page.path.replace(":makerspaceID", String(m.id)))} />
                        </Stack>
                      ))
                      : <CopyLink url={buildAppUrl(base, basePath, page.path)} />}
                  </Stack>
                </Card>
              </Grid>
            ))}
          </Grid>
        );
      }} />
    </Stack>
  );
}
