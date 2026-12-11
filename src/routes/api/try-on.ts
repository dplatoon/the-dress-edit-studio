import { createFileRoute } from "@tanstack/react-router";
import { importedListingSchema, storeForUrl } from "@/lib/catalog-import";

import {
  buildTryOnPrompt,
  isBodySilhouette,
  isTryOnScene,
  type TryOnGarmentDetails,
} from "@/lib/try-on-prompt";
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
        let garmentDetails: TryOnGarmentDetails;

        if (garmentId === "imported") {
          let listing;
          try { listing = importedListingSchema.safeParse(JSON.parse(String(incomingForm.get("importedListing")))); }
          catch { return jsonError("The imported listing is invalid.", 400); }
          if (!listing.success || storeForUrl(listing.data.productUrl)?.name !== listing.data.sourceName) return jsonError("Choose a supported imported product listing.", 400);
          garmentDetails = { category: listing.data.category, listingName: listing.data.name, retailer: listing.data.sourceName };
        } else if (garmentId === "custom") {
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
            ...(item.sourceName
              ? { listingName: item.name, retailer: item.sourceName }
              : { cut: item.cut, fabric: item.fabric, color: item.color }),
          };
        } else {
          return jsonError("Choose a wardrobe piece or upload a garment image.", 400);
        }

        const personMode = incomingForm.get("personMode");
        if (personMode !== "face" && personMode !== "studio-model") {
          return jsonError("Choose a face photo or a studio model.", 400);
        }

        const bodySilhouette = incomingForm.get("bodySilhouette");
        const scene = incomingForm.get("scene");
        if (
          typeof bodySilhouette !== "string" ||
          !isBodySilhouette(bodySilhouette) ||
          typeof scene !== "string" ||
          !isTryOnScene(scene)
        ) {
          return jsonError("Choose a body silhouette and background scene.", 400);
        }

        const stream = incomingForm.get("stream") !== "false";
        const payload = {
          model: "openai/gpt-image-2.5-sunburst" as const,
          image: [personImage, garmentImage],
          prompt: buildTryOnPrompt(garmentDetails, personMode, bodySilhouette, scene),
          size: "1024x1536",
          ...(stream ? { partial_images: 1 } : {}),
        };

        try {
          const { editImage, editImageStream } = await import("@lovable.dev/ai-gateway");
          if (stream) {
            const generated = await editImageStream(payload, { signal: request.signal });
            return generated.toResponse();
          }

          const generated = await editImage(payload, { signal: request.signal });
          return Response.json(generated);
        } catch (error) {
          const message = error instanceof Error ? error.message : "The image service could not be reached.";
          const statusValue =
            error !== null && typeof error === "object" && "httpStatus" in error
              ? error["httpStatus"]
              : undefined;
          const status =
            typeof statusValue === "number" && statusValue >= 400 && statusValue <= 599
              ? statusValue
              : 502;
          return jsonError(message, status);
        }
      },
    },
  },
});