import { useState } from "react";
import SearchBar from "../../../common/SearchBar";
import { Button, Divider, Stack, Typography } from "@mui/material";
import CreateIcon from "@mui/icons-material/Create";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "react-toastify";
import { REORDER_ANNOUNCEMENTS } from "../../../queries/reorderQueries";
import { moveItem } from "../../../common/ReorderButtons";
import RequestWrapper from "../../../common/RequestWrapper";
import { GET_ANNOUNCEMENTS } from "../../../queries/announcementsQueries";
import AnnouncementModule from "./AnnouncementModule";
import { useIsMobile } from "../../../common/IsMobileProvider";
import { useMakeTheme } from "../../../common/MakeThemeProvider";


export default function AnnouncementsPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const makeTheme = useMakeTheme();

  const getAnnouncementsResults = useQuery(GET_ANNOUNCEMENTS);

  const [reorderAnnouncements] = useMutation(REORDER_ANNOUNCEMENTS, {
    refetchQueries: [{ query: GET_ANNOUNCEMENTS }],
    onError: (error) => toast.error(`Failed to reorder announcements: ${error.message}`),
  });

  const [searchText, setSearchText] = useState("");

  const allAnnouncements: { id: number; title: string }[] = getAnnouncementsResults.data?.getAllAnnouncements ?? [];
  const handleMove = (fromIndex: number, toIndex: number) => {
    reorderAnnouncements({ variables: { ids: moveItem(allAnnouncements, fromIndex, toIndex).map((a) => a.id) } });
  };

  const handleNewAnnouncementClicked = async () => {
    navigate(`/admin/announcements/new`);
  };

  return (
    <RequestWrapper
      loading={getAnnouncementsResults.loading}
      error={getAnnouncementsResults.error}
    >
      <Stack padding="25px" spacing={2}>
        <title>{`Manage Announcements | ${makeTheme.title}`}</title>
        <Typography variant="h4">Edit Announcements</Typography>
        <Stack direction={isMobile ? "column" : "row"} alignItems="center" spacing={1}>
          <SearchBar
            placeholder="Search announcements"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <Button
            loading={false}
            variant="outlined"
            startIcon={<CreateIcon />}
            onClick={handleNewAnnouncementClicked}
            sx={{ height: 40 }}
          >
            New announcement
          </Button>
        </Stack>

        <Stack
          alignItems="stretch"
          sx={{ width: "100%" }}
          divider={<Divider flexItem />}
        >
          {allAnnouncements
            .map((m, index) => ({ m, index }))
            .filter(({ m }) =>
              m.title
                .toLocaleLowerCase()
                .includes(searchText.toLocaleLowerCase())
            )
            .map(({ m, index }) => (
              <AnnouncementModule
                key={m.id}
                id={m.id}
                title={m.title}
                index={index}
                count={allAnnouncements.length}
                reorderDisabled={searchText !== ""}
                onMove={handleMove}
              />
            ))}
        </Stack>
      </Stack>
    </RequestWrapper>
  );
}
