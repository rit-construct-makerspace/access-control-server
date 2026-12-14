/** HomeCardsRepository.ts
 * DB operations for the HomeCards table (news / blog / link cards)
 */

import { EntityNotFound } from "../../../EntityNotFound.js";
import { knex } from "../../knex/index.js";
import { HomeCardRow } from "../../knex/tables.js";

export interface HomeCardInput {
  title: string;
  description: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  date?: string | null;
}

const clean = (v?: string | null) => (v && v.trim() !== "" ? v.trim() : null);

function toRow(card: HomeCardInput) {
  return {
    title: card.title,
    description: card.description,
    imageUrl: clean(card.imageUrl),
    linkUrl: clean(card.linkUrl),
    date: clean(card.date),
  };
}

/** Newest dated cards first, undated cards after in newest-created order */
export async function getHomeCards(): Promise<HomeCardRow[]> {
  return knex("HomeCards").orderByRaw('"date" desc nulls last').orderBy("id", "desc");
}

export async function getHomeCardByID(id: number): Promise<HomeCardRow> {
  const card = await knex("HomeCards").first().where({ id });
  if (!card) throw new EntityNotFound(`Card #${id} not found`);
  return card;
}

export async function createHomeCard(card: HomeCardInput): Promise<HomeCardRow> {
  const [row] = await knex("HomeCards").insert(toRow(card), "id");
  return getHomeCardByID(row.id);
}

export async function updateHomeCard(id: number, card: HomeCardInput): Promise<HomeCardRow> {
  await getHomeCardByID(id);
  await knex("HomeCards").where({ id }).update(toRow(card));
  return getHomeCardByID(id);
}

export async function deleteHomeCard(id: number): Promise<boolean> {
  await knex("HomeCards").where({ id }).delete();
  return true;
}
