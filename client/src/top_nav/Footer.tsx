import { AppBar, Box, Button, Link, Stack, Typography } from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import SlackIcon from "../common/SlackIcon";
import { useIsMobile } from "../common/IsMobileProvider";
import { useBranding } from "../common/BrandingProvider";

export default function Footer() {
  const isMobile = useIsMobile();
  const branding = useBranding();

  const cookieStatement = branding.cookieStatement === "" ? null : <Typography variant="body1">
    {branding.cookieStatement}
    {
      branding.cookieStatementUrl === "" ? null : <>
        {" "}
        <Link href={branding.cookieStatementUrl} underline="always" color="inherit">
          Cookie Statement.
        </Link>
      </>
    }
  </Typography>;

  const footerImage = branding.footerImageUrl === "" ? null : <img
    src={branding.footerImageUrl}
    alt=""
    height="40px"
    style={{ paddingLeft: "10px" }}
  />;

  return (
    <Stack marginTop="auto" justifyContent="flex-end">
      <AppBar position="static">
        <Stack
          direction={isMobile ? "column" : "row"}
          width="auto" padding="20px"
          justifyContent="space-between"
          alignItems={isMobile ? "start" : "center"}
          spacing={1}
        >
          <Stack spacing={1}>
            {
              branding.footerTagline === "" && (isMobile || footerImage === null) ? null :
                <Typography variant={isMobile ? "h5" : "h4"} display={"flex"} alignItems={"center"}>
                  {branding.footerTagline}
                  {isMobile ? null : footerImage}
                </Typography>
            }
            {
              branding.contactEmail === "" ? null :
                <Typography color="inherit">
                  Contact Us:{" "}
                  <Link href={`mailto:${branding.contactEmail}`} underline="always" color="inherit">
                    {branding.contactEmail}
                  </Link>
                </Typography>
            }
            {isMobile ? null : cookieStatement}
          </Stack>
          <Stack
            direction={"row"}
            spacing={2}
            justifyContent={isMobile ? "space-between" : "start"}
            width={isMobile ? "100%" : undefined}
            alignItems={"center"}
          >
            {
              branding.slackUrl === "" ? null :
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={() => open(branding.slackUrl, "_blank")}
                >
                  <Stack direction={"column"} spacing={"10px"} alignItems={"center"}>
                    <Box display="flex" alignItems="center" justifyContent="center" sx={{ width: "35px", height: "35px" }} >
                      <SlackIcon sx={{ fontSize: "29px" }} />
                    </Box>
                    Slack
                  </Stack>
                </Button>
            }
            {isMobile ? footerImage : null}
            {
              branding.helpUrl === "" ? null :
                <Button variant="contained" color="info" onClick={() => open(branding.helpUrl, "_blank")}>
                  <Stack direction={"column"} spacing={"10px"} alignItems={"center"}>
                    <HelpOutlineIcon fontSize="large" />
                    Help
                  </Stack>
                </Button>
            }

          </Stack>
          {isMobile ? cookieStatement : null}
        </Stack>
      </AppBar>
    </Stack>
  );
}
