/** AnnouncementsRepository.ts
 * DB operations endpoint for Announcements table
 */

import { EntityNotFound } from "../../../EntityNotFound.js";
import { knex } from "../../knex/index.js";
import { AnnouncementRow } from "../../knex/tables.js";
import { applyOrder } from "../ordering.js";

/**
 * fetch every Announcement
 * @returns array of AnnouncementRow
 */
export async function getAnnouncements() {
  return knex("Announcements").orderBy([{ column: "sortOrder", order: "asc" }, { column: "id", order: "desc" }]);
}

/**
 *
 * @param announcementID the unique ID of the announcement to retrieve
 * @returns AnnouncementRow the Announcment at requested ID
 * @throws EntityNotFound on nonexistent ID
 */
export async function getAnnouncementByID(announcementID: number): Promise<AnnouncementRow> {
  const announcement = await knex("Announcements").first().where("id", announcementID);
  if (!announcement) throw new EntityNotFound(`Announcement #${announcementID} not found`);

  return announcement;
}

/**
 * Create an announcement and append it to the table
 * @param announcement title and description of the announcment
 * @returns AnnouncementRow complete object with ID
 */
export async function createAnnouncement(announcement: {
  title: string;
  description: string;
  linkText: string;
  linkUrl: string;
}): Promise<AnnouncementRow> {
  const [newID] = await knex("Announcements").insert(announcement, "id");
  return await getAnnouncementByID(newID.id);
}

/**
 * Update the Title and Description of the Announcment at ID
 * @param announcement existing id, updated title, and updated description of the announcment
 * @returns AnnouncmentRow updated Announcement
 */
export async function updateAnnouncement(announcement: {
  id: number;
  title: string;
  description: string;
  linkText: string;
  linkUrl: string;
}): Promise<AnnouncementRow> {
  await knex("Announcements")
    .where({ id: announcement.id })
    .update({
      title: announcement.title,
      description: announcement.description,
      linkText: announcement.linkText,
      linkUrl: announcement.linkUrl,
    });
  return getAnnouncementByID(announcement.id);
}

/**
 * Delete from the table the Announcement at ID
 * @param id the unique ID of the Announcment to delete
 * @returns boolean true
 */
export async function deleteAnnouncement(id: number): Promise<boolean> {
  await knex("Announcements").where({ id: id }).delete();
  return true;
}

/**
 * Set the display order of announcements
 * @param ids announcement IDs in the order they should appear
 * @returns all announcements in their new order
 */
export async function reorderAnnouncements(ids: number[]): Promise<AnnouncementRow[]> {
  const current = (await getAnnouncements()).map((a: AnnouncementRow) => a.id);
  await applyOrder("Announcements", current, ids);
  return getAnnouncements();
}
