import { Button, Card, CardActionArea, CardActions, CardContent, CardMedia, Typography, useTheme } from "@mui/material";
import { formatCardDate, HomeCard } from "../../../queries/homeCardQueries";
import ThemedMarkdown from "../../../common/ThemedMarkdown";
import { useIsMobile } from "../../../common/IsMobileProvider";
import { makeCDNLink } from "../../../common/ImageFinder";

interface HomeCardViewProps {
  card: Partial<HomeCard>;
}

export default function HomeCardView({ card }: HomeCardViewProps) {
  const theme = useTheme();
  const isMobile = useIsMobile();

  const content = (
    <>
      {card.imageUrl ? (
        <CardMedia
          component="img"
          image={makeCDNLink(card.imageUrl)}
          alt={card.title ?? ""}
          sx={{ aspectRatio: "3 / 4", width: "100%", objectFit: "cover" }}
        />
      ) : null}
      <CardContent sx={{ flexGrow: 1 }}>
        {card.date ? (
          <Typography variant="caption" color="text.secondary">
            {formatCardDate(card.date)}
          </Typography>
        ) : null}
        <Typography color={theme.palette.primary.main} variant="h5">
          {card.title}
        </Typography>
        <Typography variant="body1" component="div">
          <ThemedMarkdown>{card.description ?? ""}</ThemedMarkdown>
        </Typography>
      </CardContent>
      {card.linkUrl ? (
        <CardActions sx={{ justifyContent: "flex-end" }}>
          <Button component="span" variant="contained" color="info" size="small">
            Read More
          </Button>
        </CardActions>
      ) : null}
    </>
  );

  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column", width: isMobile ? "350px" : "400px" }}>
      {card.linkUrl ? (
        <CardActionArea
          href={card.linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start" }}
        >
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  );
}
