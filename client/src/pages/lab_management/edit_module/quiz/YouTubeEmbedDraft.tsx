import { useEffect, useState } from "react";
import styled from "styled-components";
import { Alert, Stack, TextField } from "@mui/material";
import QuizItemDraft from "./QuizItemDraft";
import { QuizItem } from "../../../../types/Quiz";
import { YOUTUBE_IFRAME_PROPS, YouTubeCheck, checkYouTubeVideo, extractYouTubeId, youtubeEmbedUrl } from "../../../../common/youtube";

const StyledIFrame = styled.iframe`
  border-radius: 4px;
  border: none;
  aspect-ratio: 16 / 9;
  width: 100%;
  max-width: 640px;
`;

interface YouTubeEmbedProps {
  index: number;
  youtubeEmbed: QuizItem;
  updateYoutubeEmbed: (updatedYoutubeEmbed: QuizItem) => void;
  onRemove: (itemId: string) => void;
  onDuplicate: (item: QuizItem) => void;
}

export default function YouTubeEmbedDraft({
  index,
  youtubeEmbed,
  updateYoutubeEmbed,
  onRemove,
  onDuplicate,
}: YouTubeEmbedProps) {
  const [check, setCheck] = useState<YouTubeCheck>("valid");

  useEffect(() => {
    if (!youtubeEmbed.text) {
      setCheck("valid");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      checkYouTubeVideo(youtubeEmbed.text, controller.signal).then((r) => {
        if (!controller.signal.aborted) setCheck(r);
      });
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [youtubeEmbed.text]);

  return (
    <QuizItemDraft onRemove={onRemove} onDuplicate={()=>onDuplicate(youtubeEmbed)} index={index} itemId={youtubeEmbed.id}>
      <Stack padding={2} spacing={2}>
        <TextField
          label="YouTube URL"
          placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
          value={youtubeEmbed.text}
          onChange={(e) => {
            updateYoutubeEmbed({ ...youtubeEmbed, text: extractYouTubeId(e.target.value) });
          }}
        />
        {check === "invalid" && (
          <Alert severity="warning">
            This doesn't look like a valid, embeddable YouTube video. Check the URL for typos.
          </Alert>
        )}
        {youtubeEmbed.text && check !== "invalid" && (
          <StyledIFrame
            src={youtubeEmbedUrl(youtubeEmbed.text)}
            {...YOUTUBE_IFRAME_PROPS}
          />
        )}
      </Stack>
    </QuizItemDraft>
  );
}
