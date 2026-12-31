"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { shareLinkPurposes, shareLinks } from "@/lib/db/schema";
import { shareLinkSchema, type ShareLinkFormValues } from "@/lib/schemas";
import { requireAuthForAction } from "@/server/auth-guard";
import {
  allPurposesExist,
  codeTaken,
  generateCode,
} from "@/server/share-links.server";
import { actionError } from "@/i18n/keys";
import { getShareLinks, type ShareLinkWithPurposes } from "@/lib/db/queries";
import type { ActionState } from "@/lib/types";

/** With the link as it is now, whose code may be one the server made up. */
export type StoredShareLink = ActionState & { link?: ShareLinkWithPurposes };

async function stored(id: string): Promise<StoredShareLink> {
  const links = await getShareLinks();
  return { success: true, link: links.find((link) => link.id === id) };
}

const NOT_FOUND = actionError("errors.shareLinks.notFound");
const CODE_TAKEN = actionError("errors.shareLinks.codeTaken");
const PURPOSE_NOT_FOUND = actionError("errors.shareLinks.purposeNotFound");

export async function createShareLink(
  input: ShareLinkFormValues
): Promise<StoredShareLink> {
  const authError = await requireAuthForAction();
  if (authError) return authError;

  const data = shareLinkSchema.parse(input);
  const code = data.code?.trim() ? data.code.trim() : generateCode();
  if (await codeTaken(code)) {
    return { success: false, error: CODE_TAKEN };
  }

  const name = data.name?.trim() || null;
  // De-duplicated because the junction's primary key is the pair: a form that
  // submits the same Purpose twice would otherwise raise a raw constraint
  // error out of the Server Action. `allPurposesExist` already compares
  // against the distinct count, so the two now agree on what was asked for.
  const purposeIds = [...new Set(data.purposeIds)];
  if (!(await allPurposesExist(purposeIds))) {
    return { success: false, error: PURPOSE_NOT_FOUND };
  }

  const id = db.transaction((tx) => {
    const [link] = tx
      .insert(shareLinks)
      .values({ code, name })
      .returning({ id: shareLinks.id })
      .all();
    tx.insert(shareLinkPurposes)
      .values(
        purposeIds.map((purposeId) => ({
          shareLinkId: link.id,
          purposeId,
        }))
      )
      .run();
    return link.id;
  });

  return stored(id);
}

export async function updateShareLink(
  id: string,
  input: ShareLinkFormValues
): Promise<StoredShareLink> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  const data = shareLinkSchema.parse(input);
  const [existing] = await db
    .select()
    .from(shareLinks)
    .where(eq(shareLinks.id, id))
    .limit(1);
  if (!existing) return { success: false, error: NOT_FOUND };

  const code = data.code?.trim() ? data.code.trim() : existing.code;
  if (code !== existing.code && (await codeTaken(code, id))) {
    return { success: false, error: CODE_TAKEN };
  }

  const name = data.name?.trim() || null;
  const purposeIds = [...new Set(data.purposeIds)];
  if (!(await allPurposesExist(purposeIds))) {
    return { success: false, error: PURPOSE_NOT_FOUND };
  }

  db.transaction((tx) => {
    tx.update(shareLinks)
      .set({ code, name })
      .where(eq(shareLinks.id, id))
      .run();
    tx.delete(shareLinkPurposes)
      .where(eq(shareLinkPurposes.shareLinkId, id))
      .run();
    tx.insert(shareLinkPurposes)
      .values(purposeIds.map((purposeId) => ({ shareLinkId: id, purposeId })))
      .run();
  });

  return stored(id);
}

export async function toggleShareLinkEnabled(id: string): Promise<ActionState> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  const [link] = await db
    .select()
    .from(shareLinks)
    .where(eq(shareLinks.id, id))
    .limit(1);
  if (!link) return { success: false, error: NOT_FOUND };

  await db
    .update(shareLinks)
    .set({ enabled: !link.enabled })
    .where(eq(shareLinks.id, id));

  return { success: true };
}

export async function rotateShareLinkCode(
  id: string
): Promise<StoredShareLink> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  const [link] = await db
    .select({ id: shareLinks.id })
    .from(shareLinks)
    .where(eq(shareLinks.id, id))
    .limit(1);
  if (!link) return { success: false, error: NOT_FOUND };

  await db
    .update(shareLinks)
    .set({ code: generateCode() })
    .where(eq(shareLinks.id, id));

  return stored(id);
}

export async function deleteShareLink(id: string): Promise<ActionState> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  db.transaction((tx) => {
    tx.delete(shareLinkPurposes)
      .where(eq(shareLinkPurposes.shareLinkId, id))
      .run();
    tx.delete(shareLinks).where(eq(shareLinks.id, id)).run();
  });

  return { success: true };
}
