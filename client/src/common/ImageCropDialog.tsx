import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Slider, Stack, Typography } from "@mui/material";
import { clampOffset, CropState, getCropGeometry, MAX_ZOOM, MIN_ZOOM } from "./cropMath";

const PADDING = 40;
const MAX_OUTPUT_WIDTH = 2048;

interface ImageCropDialogProps {
  file: File;
  /** Width / height of the area the image will be shown in */
  aspect: number;
  /** Approximate width in pixels the image is shown at, used for the low-resolution warning */
  displayWidth?: number;
  /** Shape of the preview window; the saved image is still the full rectangle */
  round?: boolean;
  onCancel: () => void;
  onConfirm: (cropped: Blob) => void;
}

export default function ImageCropDialog(props: ImageCropDialogProps) {
  const { file, aspect, displayWidth, onCancel, onConfirm } = props;
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [state, setState] = useState<CropState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  const frameW = Math.min(360, Math.max(160, (typeof window === "undefined" ? 360 : window.innerWidth) - 140));
  const frameH = frameW / aspect;
  const boxW = frameW + PADDING * 2;
  const boxH = frameH + PADDING * 2;

  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setFailed(true);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  const geometry = image ? getCropGeometry(image.naturalWidth, image.naturalHeight, frameW, frameH, state) : null;
  const lowRes = geometry !== null && displayWidth !== undefined && geometry.sourcePixelsAcross < displayWidth;

  function update(next: CropState) {
    if (image) {
      setState(clampOffset(image.naturalWidth, image.naturalHeight, frameW, frameH, next));
    }
  }

  function confirm() {
    if (!image || !geometry) {
      return;
    }
    const outW = Math.max(1, Math.min(MAX_OUTPUT_WIDTH, Math.round(geometry.sourcePixelsAcross)));
    const outH = Math.max(1, Math.round(outW / aspect));
    const ratio = outW / frameW;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, geometry.left * ratio, geometry.top * ratio, geometry.width * ratio, geometry.height * ratio);
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
    canvas.toBlob((blob) => { if (blob) { onConfirm(blob); } }, type, 0.92);
  }

  return (
    <Dialog open onClose={onCancel} maxWidth="sm">
      <DialogTitle>Crop image</DialogTitle>
      <DialogContent>
        {failed ? <Alert severity="error">This image couldn't be read.</Alert> : (
          <Stack spacing={2} alignItems="center">
            <Typography variant="body2">Drag to move the image, and use the slider or scroll wheel to zoom. The bright area is what will be kept.</Typography>
            <Box
              sx={{ position: "relative", width: boxW, height: boxH, overflow: "hidden", touchAction: "none", cursor: "grab", bgcolor: "common.white", userSelect: "none" }}
              onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => {
                if (!drag.current) { return; }
                const dx = e.clientX - drag.current.x;
                const dy = e.clientY - drag.current.y;
                drag.current = { x: e.clientX, y: e.clientY };
                update({ ...state, offsetX: state.offsetX + dx, offsetY: state.offsetY + dy });
              }}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              onWheel={(e) => update({ ...state, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))) })}
            >
              {geometry && (
                <img
                  src={url}
                  alt=""
                  draggable={false}
                  style={{
                    position: "absolute", left: PADDING + geometry.left, top: PADDING + geometry.top,
                    width: geometry.width, height: geometry.height, maxWidth: "none",
                  }}
                />
              )}
              <Box
                sx={{
                  position: "absolute", left: PADDING, top: PADDING, width: frameW, height: frameH,
                  boxShadow: "0 0 0 2000px rgba(128,128,128,0.65)", outline: "2px solid white", borderRadius: props.round ? "50%" : 0, pointerEvents: "none",
                }}
              />
            </Box>
            <Slider
              aria-label="Zoom"
              min={MIN_ZOOM} max={MAX_ZOOM} step={0.01}
              value={state.zoom}
              onChange={(_e, v) => update({ ...state, zoom: v as number })}
              sx={{ width: boxW - 40 }}
            />
            {geometry?.hasEmptyArea && (
              <Alert severity="warning" sx={{ width: "100%" }}>The image doesn't fill the crop area, so the difference will be filled in white.</Alert>
            )}
            {lowRes && (
              <Alert severity="warning" sx={{ width: "100%" }}>
                This crop may look low-resolution: it is about {Math.round(geometry.sourcePixelsAcross)}px wide but is displayed at around {displayWidth}px.
              </Alert>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" onClick={confirm} disabled={!image}>Crop & upload</Button>
      </DialogActions>
    </Dialog>
  );
}
