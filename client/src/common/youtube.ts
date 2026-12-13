/**
 * Extract a YouTube video ID from a watch/short/embed URL. Falls back to the raw
 * input (trimmed) so a bare video ID keeps working.
 */
export function extractYouTubeId(input: string): string {
  const value = input.trim();
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.split("/")[1] || value;
    const v = url.searchParams.get("v");
    if (v) return v;
    const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/);
    return match ? match[1] : value;
  } catch (_exc) {
    return value;
  }
}

export const youtubeEmbedUrl = (idOrUrl: string): string =>
  `https://www.youtube.com/embed/${encodeURIComponent(extractYouTubeId(idOrUrl))}`;

export type YouTubeCheck = "valid" | "invalid" | "unknown";

/**
 * Check that a video exists and is embeddable using YouTube's oEmbed endpoint.
 * Returns "unknown" when the check itself fails (e.g. offline) so we don't warn falsely.
 */
export async function checkYouTubeVideo(id: string, signal?: AbortSignal): Promise<YouTubeCheck> {
  if (!/^[\w-]{11}$/.test(id)) return "invalid";
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
      { signal }
    );
    if (res.ok) return "valid";
    return [400, 401, 403, 404].includes(res.status) ? "invalid" : "unknown";
  } catch (_exc) {
    return "unknown";
  }
}

export const YOUTUBE_IFRAME_PROPS = {
  allow:
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
  allowFullScreen: true,
  referrerPolicy: "strict-origin-when-cross-origin" as const,
  title: "YouTube video player",
};
