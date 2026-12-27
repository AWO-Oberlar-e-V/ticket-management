"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import prisma from "@/prisma/client";

// Server actions accept at most 1 MB; the browser shrinks photos below that.
const MAX_BYTES = 950_000;

/** Stores or replaces the title photo; without a file it is removed. */
export async function saveEventImage(
  eventId: string,
  formData: FormData | null,
): Promise<{ success: boolean; error?: string }> {
  if (!(await isAdmin())) {
    return { success: false, error: "Keine Berechtigung für diese Aktion." };
  }
  try {
    if (!formData) {
      await prisma.eventImage.deleteMany({ where: { eventId } });
    } else {
      const file = formData.get("file");
      if (!(file instanceof Blob) || file.size > MAX_BYTES) {
        return { success: false, error: "Das Titelfoto ist zu groß." };
      }
      const data = new Uint8Array(await file.arrayBuffer());
      const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
      if (!isJpeg) {
        return {
          success: false,
          error: "Das Titelfoto ist kein gültiges Bild.",
        };
      }
      await prisma.eventImage.upsert({
        where: { eventId },
        create: { eventId, data },
        update: { data },
      });
    }
    revalidatePath(`/veranstaltungen/${eventId}`);
    return { success: true };
  } catch (error) {
    console.error("Error saving event image:", error);
    return {
      success: false,
      error: "Das Titelfoto konnte nicht gespeichert werden.",
    };
  }
}
