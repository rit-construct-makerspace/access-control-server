import { CardActionArea, IconButton, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import CreateIcon from "@mui/icons-material/Create";
import ReorderButtons from "../../../common/ReorderButtons";


interface AnnouncementModuleProps {
  id: number;
  title: string;
  index: number;
  count: number;
  reorderDisabled?: boolean;
  onMove: (fromIndex: number, toIndex: number) => void;
}

export default function AnnouncementModule({ id, title, index, count, reorderDisabled, onMove }: AnnouncementModuleProps) {
  const navigate = useNavigate();

  return (
    <CardActionArea
      sx={{ p: 1, pl: 2 }}
      onClick={() => navigate("/admin/announcements/" + id)}
    >

      <Stack direction="row" alignItems="center" spacing={2}>

        <IconButton>
          <CreateIcon />
        </IconButton>

        <Typography
          variant="body1"
          fontWeight={500}
          component="div"
          flexGrow={1}
        >
          {title}
        </Typography>
        <ReorderButtons index={index} count={count} disabled={reorderDisabled} onMove={onMove} />
      </Stack>
    </CardActionArea>
  );
}
