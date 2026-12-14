import { knex } from "../../knex/index.js";
import { DEFAULT_SIGNUP_BLOCKS, ensureNameBlock, SignupBlock, validateSignupBlocks } from "../../../signup/signupForm.js";

const ROW_ID = 1;

/** The admin-edited sign-up form, or the default one if it has never been edited */
export async function getSignupForm(): Promise<SignupBlock[]> {
  const row = await knex("SignupForm").where({ id: ROW_ID }).first();
  return ensureNameBlock((row?.blocks as SignupBlock[] | undefined) ?? DEFAULT_SIGNUP_BLOCKS);
}

export async function updateSignupForm(blocks: unknown): Promise<SignupBlock[]> {
  const valid = validateSignupBlocks(blocks);
  await knex("SignupForm")
    .insert({ id: ROW_ID, blocks: JSON.stringify(valid) as unknown as object })
    .onConflict("id")
    .merge();
  return valid;
}

export async function resetSignupForm(): Promise<SignupBlock[]> {
  await knex("SignupForm").where({ id: ROW_ID }).delete();
  return DEFAULT_SIGNUP_BLOCKS;
}
