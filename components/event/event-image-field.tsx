"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { saveEventImage } from "@/lib/actions/event-image";

/**
 * undefined: unchanged, null: remove, otherwise the new photo (JPEG). It is a
 * promise so that saving waits for a photo that is still being shrunk.
 */
export type ImageChange = Promise<Blob> | null | undefined;

/** Longest side in pixels; enough for a 130 mm wide print at 300 dpi. */
const MAX_SIDE = 1600;
const MAX_BYTES = 900_000;

/** Shrinks a photo and converts it to JPEG (this also drops GPS data). */
async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas nicht verfügbar");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5, 0.3]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("Bild zu groß");
}

/** Saves the choice made in the form. Shows an error itself. */
export async function submitEventImage(eventId: string, change: ImageChange) {
  if (change === undefined) return;
  try {
    let formData: FormData | null = null;
    if (change) {
      formData = new FormData();
      formData.set("file", await change, "titelfoto.jpg");
    }
    const result = await saveEventImage(eventId, formData);
    if (!result.success) toast.error(result.error);
  } catch (error) {
    console.error(error);
    toast.error("Das Titelfoto konnte nicht gespeichert werden.");
  }
}

export function EventImageField({
  currentUrl,
  onChange,
}: {
  /** Address of the photo already stored, if any. */
  currentUrl?: string;
  onChange: (change: ImageChange) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(currentUrl);

  // Free the memory of a preview that is no longer shown.
  useEffect(
    () => () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const jpeg = toJpeg(file);
    onChange(jpeg);
    try {
      setPreview(URL.createObjectURL(await jpeg));
    } catch {
      setPreview(currentUrl);
      onChange(undefined);
      toast.error(
        "Dieses Bild kann nicht gelesen werden. Bitte JPG oder PNG verwenden.",
      );
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="event-image">Titelfoto</Label>
      <p className="text-sm text-muted-foreground">
        Wird innen auf der gedruckten Karte gezeigt. Am besten im Querformat.
      </p>
      {preview && (
        // biome-ignore lint/performance/noImgElement: private or local image, no optimizer
        <img
          src={preview}
          alt="Titelfoto"
          className="max-h-48 max-w-full rounded-md border"
        />
      )}
      <input
        ref={inputRef}
        id="event-image"
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="mr-2 h-4 w-4" />
          {preview ? "Foto ersetzen" : "Foto auswählen"}
        </Button>
        {preview && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setPreview(undefined);
              onChange(currentUrl ? null : undefined);
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Foto entfernen
          </Button>
        )}
      </div>
    </div>
  );
}
