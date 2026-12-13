import { useMutation } from "@apollo/client/react";
import { Box, Button, Divider, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography, useTheme } from "@mui/material";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import SaveIcon from "@mui/icons-material/Save";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import { useMakeTheme } from "../../common/MakeThemeProvider";
import { useBranding, useSetBranding } from "../../common/BrandingProvider";
import { RESET_SITE_BRANDING, UPDATE_SITE_BRANDING } from "../../queries/brandingQueries";
import { SiteBranding, SiteBrandingKey } from "../../types/site_settings/SiteBranding";
import StaffActionPicker from "../../common/StaffActionPicker";
import { ALERT_COLORS } from "../../top_nav/SiteAlertBar";
import FileUploadButton from "../../common/FileUploadButton";
import { uploadedFileLink } from "../../common/ImageFinder";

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
    title: "Call to Action Buttons",
    fields: [
      { key: "signupButtonText", label: "Sign-up Button Text", helperText: "Button shown to logged-out visitors. Leave blank to hide it." },
      { key: "startingModuleId", label: "Required Training Module ID", helperText: "ID of the training module new users are prompted to complete. Leave blank to hide the training button." },
      { key: "trainingButtonText", label: "Training Button Text", helperText: "Button shown to logged-in users who haven't passed the required training." }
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
      { key: "siteDomain", label: "Site Domain", helperText: "Public address of this site, e.g. make.example.edu. Used for short links and signage (including the signage QR code). Leave blank to use the current address." }
          ]
        },
        {
          title: "Analytics",
          fields: [
            { key: "analyticsId", label: "Google Analytics ID", helperText: "Measurement ID such as G-XXXXXXXXXX. Leave blank to disable analytics. Takes effect on the next page load. Warning: enabling Google Analytics sets non-essential cookies and may make the site non-compliant with GDPR (and similar privacy laws) for visitors in those regions." }
    ]
  }
];

export default function BrandingPage() {
  const makeTheme = useMakeTheme();
  const theme = useTheme();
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
      // Values saved earlier carry Apollo's __typename, which the input type rejects
      const { __typename, ...input } = values as SiteBranding & { __typename?: string };
      const result = await updateSiteBranding({ variables: { branding: input } });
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
      <Divider />
      <Typography variant="h6">Favicon</Typography>
      <Stack direction={"row"} spacing={2} alignItems={"flex-start"}>
        <TextField
          label="Favicon URL"
          helperText="Icon shown in the browser tab (http(s) URL or a path starting with /). Leave blank for the built-in favicon. Use a square PNG, at least 48×48 px (192×192 recommended). Takes effect on the next page load."
          value={values.faviconUrl}
          onChange={(e) => setValues({ ...values, faviconUrl: e.target.value })}
          fullWidth
        />
        <FileUploadButton
          variant="contained"
          text="Upload"
          accept="image/png,image/jpeg,image/gif,image/webp"
          unsupportedMessage="unsupported file type (use a square PNG, JPEG, GIF or WebP)"
          sx={{ height: "56px", flexShrink: 0 }}
          endpoint="/api/uploads/web-content"
          onUpload={(id) => setValues({ ...values, faviconUrl: uploadedFileLink(id) })}
        />
      </Stack>
      <Divider />
      <Typography variant="h6">Alert Bar</Typography>
      <Typography variant="body2" color="text.secondary">
        A site-wide banner for critical information. It is shown in addition to account alerts such as holds, never instead of them.
      </Typography>
      <FormControlLabel
        control={<Switch checked={values.alertEnabled === "true"} onChange={(e) => setValues({ ...values, alertEnabled: String(e.target.checked) })} />}
        label="Show alert bar"
      />
      <TextField
        label="Alert Text"
        helperText="Supports Markdown."
        multiline
        value={values.alertText}
        onChange={(e) => setValues({ ...values, alertText: e.target.value })}
        fullWidth
      />
      <TextField
        select
        label="Color"
        helperText="Taken from the active theme."
        value={values.alertColor}
        onChange={(e) => setValues({ ...values, alertColor: e.target.value })}
        fullWidth
      >
        {ALERT_COLORS.map((color) => (
          <MenuItem key={color} value={color} sx={{ textTransform: "capitalize" }}>
            <Stack direction={"row"} spacing={1.5} alignItems={"center"}>
              <Box sx={{ width: 20, height: 20, borderRadius: "4px", border: 1, borderColor: "divider", bgcolor: theme.palette[color].main }} />
              <span>{color}</span>
            </Stack>
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label="Icon"
        helperText="Optional. Any name from fonts.google.com/icons, e.g. warning or campaign."
        value={values.alertIcon}
        onChange={(e) => setValues({ ...values, alertIcon: e.target.value })}
        fullWidth
      />
      <TextField
        select
        label="Shown To"
        value={values.alertAudience}
        onChange={(e) => setValues({ ...values, alertAudience: e.target.value })}
        fullWidth
      >
        <MenuItem value="everyone">Everyone</MenuItem>
        <MenuItem value="users">Logged-in users only</MenuItem>
      </TextField>
      <FormControlLabel
        control={<Switch checked={values.alertDismissable === "true"} onChange={(e) => setValues({ ...values, alertDismissable: String(e.target.checked) })} />}
        label="Users can dismiss the alert"
      />
      <Divider />
      <Typography variant="h6">Hidden Staff Actions</Typography>
      <Typography variant="body2" color="text.secondary">
        Checked links are hidden from the staff bar in every makerspace. The pages still exist, only the links are removed.
      </Typography>
      <StaffActionPicker
        value={values.hiddenStaffActions}
        onChange={(hiddenStaffActions) => setValues({ ...values, hiddenStaffActions })}
      />
    </Stack>
  );
}
