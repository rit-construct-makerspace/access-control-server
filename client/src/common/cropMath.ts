export interface CropState {
  /** Zoom relative to the "cover" scale (1 fills the frame exactly) */
  zoom: number;
  /** Offset of the image centre from the frame centre, in frame pixels */
  offsetX: number;
  offsetY: number;
}

export interface CropGeometry {
  /** Frame pixels per source pixel */
  scale: number;
  /** Source image rectangle in frame pixels */
  left: number;
  top: number;
  width: number;
  height: number;
  /** True when part of the frame is not covered by the image (filled white) */
  hasEmptyArea: boolean;
  /** Number of source pixels spanning the frame width */
  sourcePixelsAcross: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 5;

export function getCropGeometry(
  imgW: number, imgH: number, frameW: number, frameH: number, state: CropState,
): CropGeometry {
  const scale = Math.max(frameW / imgW, frameH / imgH) * state.zoom;
  const width = imgW * scale;
  const height = imgH * scale;
  const left = (frameW - width) / 2 + state.offsetX;
  const top = (frameH - height) / 2 + state.offsetY;
  const eps = 0.5;
  return {
    scale, left, top, width, height,
    hasEmptyArea: left > eps || top > eps || left + width < frameW - eps || top + height < frameH - eps,
    sourcePixelsAcross: frameW / scale,
  };
}

/** Keeps at least a sliver of the image inside the frame so it can't be lost off-screen */
export function clampOffset(
  imgW: number, imgH: number, frameW: number, frameH: number, state: CropState,
): CropState {
  const scale = Math.max(frameW / imgW, frameH / imgH) * state.zoom;
  const maxX = (imgW * scale + frameW) / 2 - 20;
  const maxY = (imgH * scale + frameH) / 2 - 20;
  return {
    ...state,
    offsetX: Math.min(maxX, Math.max(-maxX, state.offsetX)),
    offsetY: Math.min(maxY, Math.max(-maxY, state.offsetY)),
  };
}
