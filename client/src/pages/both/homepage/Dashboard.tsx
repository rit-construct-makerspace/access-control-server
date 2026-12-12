import { Box, Button, Divider, Grid, IconButton, Stack } from "@mui/material";
import { useCurrentUser } from "../../../common/CurrentUserProvider";
import Typography from "@mui/material/Typography";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client/react";
import { GET_MAKERSPACES_WITH_HOURS, MakerspaceWithHours } from "../../../queries/makerspaceQueries";
import MakerspaceCard from "./MakerspaceCard";
import { Announcement, GET_ANNOUNCEMENTS } from "../../../queries/announcementsQueries";
import AnnouncementCard from "./AnnouncementCard";
import HomeCardView from "./HomeCardView";
import { GET_HOME_CARDS, HomeCard, MAX_HOME_CARDS } from "../../../queries/homeCardQueries";
import RequestWrapper2 from "../../../common/RequestWrapper2";
import GET_EVENTS, { MakeEvent } from "../../../queries/eventQueries";
import EventCard from "./EventCard";
import EditIcon from "@mui/icons-material/Edit";
import { isAdmin } from "../../../common/PrivilegeUtils";
import { useIsMobile } from "../../../common/IsMobileProvider";
import { useMakeTheme } from "../../../common/MakeThemeProvider";
import { getPlaceholderImage, useBranding } from "../../../common/BrandingProvider";

export function Dashboard() {
  const currentUser = useCurrentUser();
  const adminMode = isAdmin(currentUser);
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const makeTheme = useMakeTheme();
  const branding = useBranding();

  const getMakerspacesResult = useQuery(GET_MAKERSPACES_WITH_HOURS);
  const getAnnouncementsResult = useQuery(GET_ANNOUNCEMENTS);
  const getHomeCardsResult = useQuery(GET_HOME_CARDS);
  const getEvents = useQuery(GET_EVENTS);



  function NewUserHeader(loggedIn: boolean, finishedTraining: boolean){
    if (finishedTraining && loggedIn){
      return undefined
    }
    function buttonAction(){
      if (!loggedIn){
        window.location.replace(import.meta.env.VITE_LOGIN_URL + "?redir=" + import.meta.env.VITE_ORIGIN + window.location.pathname)
      } else {
        // navigate to quiz
        navigate(`/maker/training/${startingModuleId}`)
      }
    }
    const buttonColor = loggedIn ? "primary" :  "secondary"
    const buttonText = !loggedIn ? branding.signupButtonText : branding.trainingButtonText
    return <Stack justifyContent={"center"} alignItems={"center"} spacing={"10px"} paddingY={"1em"} margin={"10px"}>
      <Typography variant="h2" fontWeight={"bold"} display={"inline"} textAlign={"center"}>
          {branding.welcomeMessage}
      </Typography>
      {buttonText.trim() === "" ? undefined :
      <Button variant="contained" sx={{borderRadius: "2.5em", paddingX: "2em", textTransform: 'none'}} onClick={buttonAction} color={buttonColor}>
        <Typography fontSize={"2.5em"}  fontWeight={"bold"} display={"inline"}>
            {buttonText}
        </Typography>
        </Button>}
      <Typography variant="h3" fontWeight={"bold"} display={"inline"}  textAlign={"center"}>
        Select a makerspace to learn more:
      </Typography>  
    </Stack>
  }
  
  const startingModuleId = branding.startingModuleId.trim()
  const finishedTraining = startingModuleId == "" ? true : currentUser.passedModules.map(o => Number(o.moduleID)).includes(Number(startingModuleId)) 
  return (
    <Box>
      <title>{makeTheme.title}</title>
      {NewUserHeader(!currentUser.visitor, finishedTraining)}
      {/* Makerspaces */}
      <RequestWrapper2
        result={getMakerspacesResult}
        render={(data) => {
          const makerspaces: MakerspaceWithHours[] = data.makerspaces;
          const filteredSpaces: MakerspaceWithHours[] = makerspaces.filter((_makerspace: MakerspaceWithHours) => true); // TODO: grab the 'archieved' field from the db and check it (more logic than that required)
          const sortedSpaces = filteredSpaces.sort((a: MakerspaceWithHours, b: MakerspaceWithHours) =>
            a.name.toLowerCase().localeCompare(b.name.toLowerCase())
          );

          return (
            <Grid
              container
              marginTop={isMobile ? "15px" : "30px"}
              justifyContent={isMobile ? "center" : "space-evenly"}
              alignItems="center"
              spacing={2}
              width="auto"
              marginLeft="0px"
            >
              {sortedSpaces.map((space: MakerspaceWithHours) => (
                <Grid>
                  <MakerspaceCard
                    id={space.id}
                    name={space.name}
                    subtitle={space.subtitle}
                    location={space.location}
                    hours={space.hours}
                    imageUrl={
                      space.imageUrl === undefined || space.imageUrl == null || space.imageUrl === ""
                        ? getPlaceholderImage()
                        : space.imageUrl
                    }
                    isMobile={isMobile}
                  />
                </Grid>
              ))}
            </Grid>
          );
        }}
      />

      {/* Announcments */}
      <RequestWrapper2
        result={getAnnouncementsResult}
        render={(data) => {
          const announcements: Announcement[] = data.getAllAnnouncements ?? [];

          // Hide the section entirely when there is nothing to announce
          if (announcements.length === 0) {
            return <></>;
          }

          return (
            <>
              <Stack direction="row" spacing={2} alignItems="center" margin="30px 30px 10px 30px">
                <Typography variant={isMobile ? "h4" : "h3"}>Announcements</Typography>
                {adminMode ? (
                  <IconButton onClick={() => navigate("/admin/announcements")} sx={{ color: "gray" }}>
                    <EditIcon />
                  </IconButton>
                ) : undefined}
              </Stack>
              <Grid
                container
                alignItems={isMobile ? "center" : "stretch"}
                justifyContent={isMobile ? "center" : "flex-start"}
                width="auto"
                marginLeft={isMobile ? "0px" : "20px"}
                spacing={2}
              >
                {announcements.map((thisAnnouncement: Announcement) => (
                  <Grid>
                    <AnnouncementCard announcement={thisAnnouncement} />
                  </Grid>
                ))}
              </Grid>
            </>
          );
        }}
      />
      {/* News / links cards */}
      {branding.cardsHidden === "true" ? null : (
        <RequestWrapper2
          result={getHomeCardsResult}
          render={(data) => {
            const cards: HomeCard[] = (data.getHomeCards ?? []).slice(0, MAX_HOME_CARDS);
            if (cards.length === 0 && !adminMode) {
              return <></>;
            }

            return (
              <>
                <Stack direction="row" spacing={2} alignItems="center" margin="30px 30px 10px 30px">
                  <Typography variant={isMobile ? "h4" : "h3"}>{branding.cardsTitle}</Typography>
                  {adminMode ? (
                    <IconButton onClick={() => navigate("/admin/cards")} sx={{ color: "gray" }}>
                      <EditIcon />
                    </IconButton>
                  ) : undefined}
                </Stack>
                <Grid
                  container
                  alignItems={isMobile ? "center" : "stretch"}
                  justifyContent={isMobile ? "center" : "flex-start"}
                  width="auto"
                  marginLeft={isMobile ? "0px" : "20px"}
                  spacing={2}
                >
                  {cards.length === 0 ? (
                    <Typography variant="body1" marginLeft="10px">
                      No cards yet. Use the edit button to add some.
                    </Typography>
                  ) : (
                    cards.map((card: HomeCard) => (
                      <Grid key={card.id}>
                        <HomeCardView card={card} />
                      </Grid>
                    ))
                  )}
                </Grid>
              </>
            );
          }}
        />
      )}
      <RequestWrapper2
        result={getEvents}
        render={(data) => {
          // null means Eventbrite isn't configured or failed, so hide the section
          if (data.events === null || data.events === undefined) {
            return <></>;
          }
          const filteredEvents: MakeEvent[] = data.events.filter(
            (event: MakeEvent) => event.ticket_availability.has_available_tickets
          );

          return (
            <Box>
              <Stack direction="row" margin="30px 30px 10px 30px" justifyContent="space-between" alignItems="center">
                <Typography variant={isMobile ? "h4" : "h3"}>Upcoming Events</Typography>
              </Stack>
              <Stack
                direction={isMobile ? "column" : "row"}
                justifyContent="flex-start"
                alignItems="stretch"
                spacing={2}
                divider={<Divider orientation={isMobile ? "horizontal" : "vertical"} flexItem />}
                margin="0px 20px 20px 20px"
              >
                {filteredEvents.length === 0 ? (
                  <Typography variant="body1" textAlign={"center"}>
                    No available events. Check back soon!
                  </Typography>
                ) : (
                  filteredEvents.map((event: MakeEvent) => (
                    <EventCard
                      name={event.name.text}
                      description={event.description.text}
                      summary={event.summary}
                      url={event.url}
                      start={event.start.local}
                      end={event.end.local}
                      logoUrl={null}
                    />
                  ))
                )}
              </Stack>
            </Box>
          );
        }}
      />
    </Box>
  );
}
