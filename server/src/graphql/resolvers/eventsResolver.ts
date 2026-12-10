/**
 * Fetch 1st page of events from EventBrite
 * @returns the event list, or null if Eventbrite isn't configured or the request fails (e.g. bad API key)
 */
async function getEvents() {
  const apiKey = process.env.EVENTBRITE_API_KEY;
  const url = process.env.EVENTBRITE_API_LIST_EVENTS_URL;
  if (!apiKey || !url) {
    return null;
  }
  try {
    const res = await fetch(`${url}?token=${encodeURIComponent(apiKey)}&order_by=start_asc&time_filter=current_future&page_size=15&expand=ticket_availability`, { method: "GET" });
    if (!res.ok) {
      console.warn(`Eventbrite request failed with status ${res.status}; hiding events.`);
      return null;
    }
    const body = await res.json();
    return Array.isArray(body?.events) ? body.events : null;
  } catch (e) {
    console.warn("Eventbrite request failed; hiding events.", e);
    return null;
  }
}

export const EventsResolver = {
  Query: {
    /**
     * Fetch all events
     * @returns all events, or null if events are unavailable
     */
    events: async (
      _parent: any,
      _args: any,
    ) => {
      return await getEvents();
    },
  }
}