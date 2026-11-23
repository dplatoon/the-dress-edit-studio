import { createFileRoute } from "@tanstack/react-router";

import { editImage, imageSettings } from "@/lib/image-gateway.server";
import {
  GARMENT_CUTS,
  GARMENT_FABRICS,
  WARDROBE_ITEMS,
  isGarmentCut,
  isGarmentFabric,
  isWardrobeCategory,
} from "@/lib/wardrobe";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function jsonError(message: string, status: number) {
  return Response.json({ message }, { status });
}

function isImageFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && ACCEPTED_IMAGE_TYPES.has(value.type);
}

function tryOnPrompt(garment: { category: string; cut: string; fabric: string; color: string }) {
  const coverageGuidance =
    garment.category === "Swimwear"
      ? "Preserve the swim garment's original coverage, straps, cut, and lining; keep the result suitable for a luxury resortwear catalog."
      : "Keep the garment's original coverage and construction; do not add accessories, logos, or styling that hides its details.";

  return [
    "Create a photorealistic luxury fashion catalog photograph showing a woman wearing the garment from the references.",
    "Reference image 1 is the person: preserve her identity, facial features, skin tone, hairstyle, body proportions, pose, and camera angle as closely as possible.",
    `Reference image 2 is the garment: reproduce its ${garment.color} color, ${garment.cut} silhouette, ${garment.fabric} texture, neckline, seams, straps, hemline, and visible construction accurately.`,
    "Fit the garment naturally to the person's body with believable fabric tension, folds, and drape; preserve authentic skin tones and natural skin texture.",
    coverageGuidance,
    "Keep the original studio setting and lighting coherent, with a full-body editorial framing and no additional people.",
  ].join(" ");
}

export const Route = createFileRoute("/api/try-on")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = request.headers.get("origin");
        if (origin && origin !== new URL(request.url).origin) {
          return jsonError("Try-on requests must come from this site.", 403);
        }

        let incomingForm: FormData;
        try {
          incomingForm = await request.formData();
        } catch {
          return jsonError("A valid photo and garment image are required.", 400);
        }

        const images = incomingForm.getAll("image[]");
        const personImage = images[0];
        const garmentImage = images[1];
        if (
          images.length !== 2 ||
          personImage === undefined ||
          garmentImage === undefined ||
          !isImageFile(personImage) ||
          !isImageFile(garmentImage)
        ) {
          return jsonError("Choose one person photo and one garment image.", 400);
        }
        if ([personImage, garmentImage].some((image) => image.size === 0 || image.size > MAX_IMAGE_BYTES)) {
          return jsonError("Each image must be under 8 MB and contain image data.", 413);
        }

        const garmentId = incomingForm.get("garmentId");
        let garmentDetails: { category: string; cut: string; fabric: string; color: string };

        if (garmentId === "custom") {
          const category = incomingForm.get("customCategory");
          const cut = incomingForm.get("customCut");
          const fabric = incomingForm.get("customFabric");
          if (
            typeof category !== "string" ||
            !isWardrobeCategory(category) ||
            typeof cut !== "string" ||
            !isGarmentCut(cut) ||
            typeof fabric !== "string" ||
            !isGarmentFabric(fabric)
          ) {
            return jsonError("Choose a category, silhouette, and fabric for your garment.", 400);
          }
          garmentDetails = { category, cut, fabric, color: "the colors shown in the reference" };
        } else if (typeof garmentId === "string") {
          const item = WARDROBE_ITEMS.find((entry) => entry.id === garmentId);
          if (!item) return jsonError("That wardrobe piece is no longer available.", 400);
          garmentDetails = {
            category: item.category,
            cut: item.cut,
            fabric: item.fabric,
            color: item.color,
          };
        } else {
          return jsonError("Choose a wardrobe piece or upload a garment image.", 400);
        }

        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return jsonError("Image rendering is not configured for this project.", 500);

        const upstreamForm = new FormData();
        upstreamForm.append("image[]", personImage, personImage.name);
        upstreamForm.append("image[]", garmentImage, garmentImage.name);
        upstreamForm.append("prompt", tryOnPrompt(garmentDetails));
        upstreamForm.append("size", "1024x1536");
        upstreamForm.set("stream", incomingForm.get("stream") === "false" ? "false" : "true");

        let upstream: Response;
        try {
          upstream = await editImage({ ...imageSettings, apiKey }, upstreamForm);
        } catch (error) {
          const message = error instanceof Error ? error.message : "The image service could not be reached.";
          return jsonError(message, 502);
        }

        const headers = new Headers({
          "Content-Type": upstream.headers.get("Content-Type") ?? "application/octet-stream",
          "Cache-Control": "no-cache, no-transform",
        });
        upstream.headers.forEach((value, name) => {
          if (name.toLowerCase().startsWith("x-lovable-aig-")) headers.set(name, value);
        });

        return new Response(upstream.body, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers,
        });
      },
    },
  },
});