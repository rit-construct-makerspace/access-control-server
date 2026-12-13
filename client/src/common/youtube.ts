/**
 * Extract a YouTube video ID from a watch/short/embed URL. Falls back to the raw
 * input (trimmed) so a bare video ID keeps working.
 */
export function extractYouTubeId(input: string): string {
  const value = input.trim();
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.split("/")[1] ?? "";
    const v = url.searchParams.get("v");
    if (v) return v;
    const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/);
    return match ? match[1] : "";
  } catch (_exc) {
    return value;
  }
}

export const youtubeEmbedUrl = (idOrUrl: string): string =>
  `https://www.youtube.com/embed/${encodeURIComponent(extractYouTubeId(idOrUrl))}`;

export const YOUTUBE_IFRAME_PROPS = {
  allow:
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
  allowFullScreen: true,
  referrerPolicy: "strict-origin-when-cross-origin" as const,
  title: "YouTube video player",
};
