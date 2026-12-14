/**
 * Full public URL for a client route. The router runs under a basename (Vite's BASE_URL, e.g. "/app/"),
 * so it has to be part of any link copied out of the app.
 */
export function buildAppUrl(origin: string, basePath: string, routePath: string): string {
  const base = basePath.replace(/^\/+|\/+$/g, "");
  const route = routePath.replace(/^\/+/, "");
  return `${origin.replace(/\/+$/, "")}${base === "" ? "" : `/${base}`}/${route}`;
}
