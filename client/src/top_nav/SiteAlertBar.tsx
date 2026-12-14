import { Box, Icon, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useEffect, useState } from "react";
import { useBranding } from "../common/BrandingProvider";
import { useCurrentUser } from "../common/CurrentUserProvider";
import ThemedMarkdown from "../common/ThemedMarkdown";

export const ALERT_COLORS = ["primary", "secondary", "error", "warning", "info", "success"] as const;
type AlertColor = typeof ALERT_COLORS[number];

const DISMISS_KEY = "dismissedSiteAlert";

// Admin-configured, site-wide alert. Shown in addition to account alerts (holds, archived), never instead of them.
export default function SiteAlertBar() {
  const branding = useBranding();
  const currentUser = useCurrentUser();
  const [dismissed, setDismissed] = useState(false);

  const text = branding.alertText.trim();
  // Editing the message brings the alert back for users who dismissed the old one
  const dismissId = `${branding.alertColor}|${branding.alertIcon}|${text}`;

  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISS_KEY) === dismissId);
  }, [dismissId]);

  if (branding.alertEnabled !== "true" || text === "") { return null; }
  if (branding.alertAudience === "users" && currentUser.visitor) { return null; }
  const dismissable = branding.alertDismissable === "true";
  if (dismissable && dismissed) { return null; }

  const color: AlertColor = (ALERT_COLORS as readonly string[]).includes(branding.alertColor)
    ? branding.alertColor as AlertColor
    : "info";
  const icon = /^[a-z0-9_]+$/.test(branding.alertIcon) ? branding.alertIcon : "";

  return (
    <Box
      role="alert"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1,
        bgcolor: `${color}.main`,
        color: `${color}.contrastText`,
        "& a": { color: "inherit" },
        "& p": { my: 0 }
      }}
    >
      {icon !== "" && <Icon baseClassName="material-symbols-outlined">{icon}</Icon>}
      <Box sx={{ flexGrow: 1 }}>
        <ThemedMarkdown>{text}</ThemedMarkdown>
      </Box>
      {dismissable && (
        <IconButton
          size="small"
          aria-label="Dismiss alert"
          sx={{ color: "inherit" }}
          onClick={() => {
            window.localStorage.setItem(DISMISS_KEY, dismissId);
            setDismissed(true);
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
    </Box>
  );
}
