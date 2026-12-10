import { useMutation } from "@apollo/client/react";
import { Button, Divider, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import { useBranding, useSetBranding } from "../../common/BrandingProvider";
import { RESET_SITE_BRANDING, UPDATE_SITE_BRANDING } from "../../queries/brandingQueries";
import { SiteBranding, SiteBrandingKey } from "../../types/site_settings/SiteBranding";

interface FieldDefinition {
  key: SiteBrandingKey;
  label: string;
  helperText: string;
  multiline?: boolean;
}

const FIELD_GROUPS: { title: string, fields: FieldDefinition[] }[] = [
  {
    title: "Home Page",
    fields: [
      { key: "welcomeMessage", label: "Welcome Message", helperText: "Heading shown at the top of the home page." },
      { key: "placeholderImageUrl", label: "Placeholder Image URL", helperText: "Image used when a makerspace has no image. Leave blank for the built-in placeholder." }
    ]
  },
  {
    title: "Footer",
    fields: [
      { key: "footerTagline", label: "Tagline", helperText: "Large text in the footer. Leave blank to hide." },
      { key: "footerImageUrl", label: "Footer Image URL", helperText: "Optional image shown next to the tagline." },
      { key: "contactEmail", label: "Contact Email", helperText: "Shown in the footer and wherever users are asked to email staff." },
      { key: "cookieStatement", label: "Cookie Statement", helperText: "Cookie notice text. Leave blank to hide the notice.", multiline: true },
      { key: "cookieStatementUrl", label: "Cookie Statement Link", helperText: "Full cookie policy page. Leave blank for no link." },
      { key: "slackUrl", label: "Slack Link", helperText: "Leave blank to hide the Slack button." },
      { key: "helpUrl", label: "Help Link", helperText: "Leave blank to hide the Help button." }
    ]
  },
  {
    title: "Links",
    fields: [
      { key: "navLinks", label: "Navigation Links", helperText: "Extra links in the top navigation, one per line as: Label | https://example.edu/page | icon_name (icon optional, any name from fonts.google.com/icons, e.g. print or menu_book). Leave blank for none.", multiline: true },
      { key: "policiesUrl", label: "Policies Link", helperText: "Shown on the signup page. Leave blank to hide." },
      { key: "siteDomain", label: "Site Domain", helperText: "Public address of this site, e.g. make.example.edu. Used for short links and signage (including the signage QR code). Leave blank to use the current address." }
          ]
        },
        {
          title: "Analytics",
          fields: [
            { key: "analyticsId", label: "Google Analytics ID", helperText: "Measurement ID such as G-XXXXXXXXXX. Leave blank to disable analytics. Takes effect on the next page load." }
    ]
  }
];

export default function BrandingPage() {
  const makeTheme = useMakeTheme();
  const branding = useBranding();
  const setBranding = useSetBranding();

  const [values, setValues] = useState<SiteBranding>(branding);
  const [updateSiteBranding, updateResult] = useMutation(UPDATE_SITE_BRANDING);
  const [resetSiteBranding, resetResult] = useMutation(RESET_SITE_BRANDING);

  useEffect(() => {
    setValues(branding);
  }, [branding]);

  async function handleSave() {
    try {
      const result = await updateSiteBranding({ variables: { branding: values } });
      const saved = (result.data as { updateSiteBranding?: SiteBranding } | null | undefined)?.updateSiteBranding;
      if (saved) setBranding(saved);
      toast.success("Branding saved!");
    } catch (e) {
      toast.error(`Failed to save branding: ${e}`);
    }
  }

  async function handleReset() {
    if (!window.confirm("Discard all changes made here and go back to the server's default configuration?")) return;
    try {
      const result = await resetSiteBranding();
      const saved = (result.data as { resetSiteBranding?: SiteBranding } | null | undefined)?.resetSiteBranding;
      if (saved) setBranding(saved);
      toast.success("Branding reset to defaults!");
    } catch (e) {
      toast.error(`Failed to reset branding: ${e}`);
    }
  }

  return (
    <Stack padding={"10px 15px"} spacing={2} width={"60%"} alignSelf={"center"}>
      <title>{`Branding | ${makeTheme.title}`}</title>
      <Stack direction={"row"} justifyContent={"space-between"} alignItems={"center"}>
        <Typography variant="h4">Branding</Typography>
        <Stack direction={"row"} spacing={1}>
          <Button
            variant="contained"
            color="error"
            startIcon={<RestartAltIcon />}
            disabled={resetResult.loading}
            onClick={handleReset}
          >
            Reset to Defaults
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<SaveIcon />}
            disabled={updateResult.loading}
            onClick={handleSave}
          >
            Save
          </Button>
        </Stack>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Text and links shown across the site. Defaults come from the server's SITE_* environment variables; saving here overrides them.
        The site title, logo and colors are managed under Themes.
      </Typography>
      {
        FIELD_GROUPS.map((group) => (
          <Stack key={group.title} spacing={2}>
            <Divider />
            <Typography variant="h6">{group.title}</Typography>
            {
              group.fields.map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  helperText={field.helperText}
                  multiline={field.multiline}
                  value={values[field.key]}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  fullWidth
                />
              ))
            }
          </Stack>
        ))
      }
    </Stack>
  );
}
