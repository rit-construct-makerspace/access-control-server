import { CardActionArea, Stack, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import { useLocation, useNavigate } from "react-router-dom";
import { originState } from "./trainingOrigin";

export default function MinimalTrainingModuleRow(props: { module: { id: number, name: string }, passed: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <CardActionArea
      sx={{ py: 2 }}
      onClick={() => navigate(`/maker/training/${props.module.id}`, { state: originState(location) })}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        {props.passed
          ? <CheckCircleIcon color="success" />
          : <CloseIcon color="error" />}

        <Typography>{props.module.name}</Typography>
      </Stack>
    </CardActionArea>
  );
}
