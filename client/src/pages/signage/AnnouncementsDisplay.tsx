import { useQuery } from "@apollo/client/react";
import { Box, Divider, LinearProgress, Slide, Typography } from "@mui/material";
import { siteBaseUrl, useBranding } from "../../common/BrandingProvider";
import { Announcement, GET_ANNOUNCEMENTS } from "../../queries/announcementsQueries";
import RequestWrapper2 from "../../common/RequestWrapper2";
import { Stack } from "@mui/system";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import ThemedMarkdown from "../../common/ThemedMarkdown";
import { slideClockState } from "./slideClock";

export default function AnnouncementsDisplay() {
  const branding = useBranding();

  const getAnnouncementsResult = useQuery(GET_ANNOUNCEMENTS, { pollInterval: 300000 });

  const [clock, setClock] = useState(() => slideClockState());
  const progress = clock.progress;

  useEffect(() => {
    const timer = setInterval(() => setClock(slideClockState()), 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <RequestWrapper2 result={getAnnouncementsResult} render={(data) => {

      const announcements: Announcement[] = data.getAllAnnouncements;

      const announcementGraphics = announcements.map((announcement: Announcement) => {
        return (
          <Stack width="100%" padding="25px" key={announcement.id} spacing={2} divider={<Divider orientation="horizontal" flexItem />}>
            <Typography fontSize={100} textAlign="center" color="primary" fontWeight="bold">{announcement.title}</Typography>
            <Typography variant="h3" textAlign="center">
              <ThemedMarkdown>{announcement.description}</ThemedMarkdown>
            </Typography>
          </Stack>
        );
      });

      const index = announcementGraphics.length > 0 ? clock.cycle % announcementGraphics.length : 0;

      return (
        <Stack width="100%" height="100vh" justifyContent="space-between">
          <Stack height={"100%"} justifyContent="space-between" overflow="hidden">
            <Slide direction="down" in={progress < 99 && progress > 1} appear={false}>
              <Box>
                {
                  announcementGraphics.slice(index, index + 1)
                }
              </Box>
            </Slide>
            <Stack direction="row" alignItems="center" justifyContent="center" spacing={4} pb="10px">
              {
                branding.siteDomain === "" ? null :
                  <Typography variant="h3">For more information, go to: <Typography textAlign="center" sx={{ textDecoration: "underline" }} fontSize={72} fontStyle="none" color="primary">{branding.siteDomain}</Typography></Typography>
              }
              <QRCode value={siteBaseUrl(branding.siteDomain)} size={256} style={{ padding: "10px", height: "auto", maxWidth: "100%" }} />
            </Stack>
          </Stack>
          <LinearProgress variant="determinate" value={progress} sx={{ height: "30px" }} />
        </Stack>
      );
    }} />
  )
}