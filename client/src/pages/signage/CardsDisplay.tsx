import { useQuery } from "@apollo/client/react";
import { Box, LinearProgress, Slide, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import RequestWrapper2 from "../../common/RequestWrapper2";
import ThemedMarkdown from "../../common/ThemedMarkdown";
import { makeCDNLink } from "../../common/ImageFinder";
import { siteBaseUrl, useBranding } from "../../common/BrandingProvider";
import { formatCardDate, GET_HOME_CARDS, HomeCard, MAX_HOME_CARDS } from "../../queries/homeCardQueries";
import { CARDS_OFFSET_MS, slideClockState } from "./slideClock";

/** Full-screen signage page that cycles through the home page cards */
export default function CardsDisplay() {
  const branding = useBranding();
  const cardsResult = useQuery(GET_HOME_CARDS, { pollInterval: 300000 });

  const [clock, setClock] = useState(() => slideClockState(CARDS_OFFSET_MS));
  const progress = clock.progress;
  const index = clock.cycle;

  useEffect(() => {
    const timer = setInterval(() => setClock(slideClockState(CARDS_OFFSET_MS)), 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <RequestWrapper2
      result={cardsResult}
      render={(data) => {
        const cards: HomeCard[] = (data.getHomeCards ?? []).slice(0, MAX_HOME_CARDS);
        const card = cards.length > 0 ? cards[index % cards.length] : undefined;

        return (
          <Stack width="100%" height="100vh" justifyContent="space-between">
            <Stack flexGrow={1} minHeight={0} justifyContent="space-between" overflow="hidden">
              <Slide direction="down" in={progress < 99 && progress > 1} appear={false}>
                <Box flexGrow={1} minHeight={0} overflow="hidden" display="flex">
                  {card ? (
                    <Stack width="100%" padding="25px" spacing={2} minHeight={0}>
                      <Stack direction="row" spacing={3} alignItems="flex-start">
                        {card.imageUrl ? (
                          <Box
                            component="img"
                            src={makeCDNLink(card.imageUrl)}
                            alt={card.title}
                            sx={{ height: "36vh", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 2, flexShrink: 0 }}
                          />
                        ) : null}
                        <Stack spacing={1} minWidth={0}>
                          <Typography                           fontSize={80} lineHeight={1.1} color="primary" fontWeight="bold">{card.title}</Typography>
                                                    {card.date ? <Typography variant="h3" color="text.secondary">{formatCardDate(card.date)}</Typography> : null}
                        </Stack>
                      </Stack>
                      {/* Long text is cut off with a fade rather than pushing the page past the screen */}
                      <Box
                        flexGrow={1}
                        minHeight={0}
                        overflow="hidden"
                        sx={{ maskImage: "linear-gradient(to bottom, black 80%, transparent 100%)" }}
                      >
                        <Typography fontSize={56} lineHeight={1.3} component="div">
                          <ThemedMarkdown>{card.description}</ThemedMarkdown>
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography variant="h2" textAlign="center" padding="25px" width="100%">Nothing to show yet.</Typography>
                  )}
                </Box>
              </Slide>
              <Stack direction="row" alignItems="center" justifyContent="center" spacing={4} pb="10px">
                {branding.siteDomain === "" ? null : (
                  <Typography variant="h3">
                    Read more at:{" "}
                    <Typography component="span" sx={{ textDecoration: "underline" }} fontSize={72} color="primary">
                      {branding.siteDomain}
                    </Typography>
                  </Typography>
                )}
                <QRCode value={siteBaseUrl(branding.siteDomain)} size={256} style={{ padding: "10px", height: "auto", maxWidth: "100%" }} />
              </Stack>
            </Stack>
            <LinearProgress variant="determinate" value={progress} sx={{ height: "30px" }} />
          </Stack>
        );
      }}
    />
  );
}
