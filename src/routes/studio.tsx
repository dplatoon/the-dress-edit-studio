import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Check, ImagePlus, Sparkles, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SiteHeader } from "@/components/try-on/site-header";
import { useWardrobe } from "@/components/try-on/wardrobe-provider";
import {
  BODY_SILHOUETTES,
  TRY_ON_SCENES,
  isBodySilhouette,
  isTryOnScene,
  type BodySilhouette,
  type TryOnScene,
} from "@/lib/try-on-prompt";
import { streamImage } from "@/lib/stream-image";
import {
  GARMENT_CUTS,
  GARMENT_FABRICS,
  STUDIO_MODELS,
  isGarmentCut,
  isGarmentFabric,
  type WardrobeCategory,
} from "@/lib/wardrobe";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>) => {
    const look = search["look"];
    return typeof look === "string" ? { look } : {};
  },
  head: () => ({
    meta: [
      { title: "SÉRIE — The Fitting Room" },
      {
        name: "description",
        content: "Choose a studio model or your own photo, then preview a dress, evening look, or swimsuit.",
      },
      { property: "og:title", content: "SÉRIE — The Fitting Room" },
      {
        property: "og:description",
        content: "Choose a studio model or your own photo, then preview a dress, evening look, or swimsuit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const BODY_SILHOUETTE_LABELS: Record<BodySilhouette, string> = {
  natural: "Editorial natural",
  curvy: "Curvy",
  athletic: "Athletic",
  petite: "Petite",
  tall: "Tall",
};

const SCENE_LABELS: Record<TryOnScene, string> = {
  studio: "Minimalist studio",
  beach: "Sunset beach resort",
  gala: "Gala & red carpet",
  penthouse: "Urban penthouse",
};

function useObjectUrl(file: File | null) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setObjectUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);

  return objectUrl;
}

async function assetAsFile(path: string, filename: string): Promise<File> {
  const response = await fetch(path);
  if (!response.ok) throw new Error("A selected studio image could not be loaded.");
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type || "image/jpeg" });
}

function StudioPage() {
  const { items } = useWardrobe();
  const search = Route.useSearch();
  const firstModel = STUDIO_MODELS[0];
  const firstItem = items[0];
  const [selectedModelId, setSelectedModelId] = useState(firstModel?.id ?? "");
  const [selectedItemId, setSelectedItemId] = useState(firstItem?.id ?? "");
  const [uploadedPerson, setUploadedPerson] = useState<File | null>(null);
  const [uploadedGarment, setUploadedGarment] = useState<File | null>(null);
  const [customCategory, setCustomCategory] = useState<WardrobeCategory>("Dresses");
  const [customCut, setCustomCut] = useState<(typeof GARMENT_CUTS)[number]>("bodycon mini");
  const [customFabric, setCustomFabric] = useState<(typeof GARMENT_FABRICS)[number]>("silk");
  const [bodySilhouette, setBodySilhouette] = useState<BodySilhouette>("natural");
  const [scene, setScene] = useState<TryOnScene>("studio");
  const [uploadError, setUploadError] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isFinalImage, setIsFinalImage] = useState(false);
  const personInputRef = useRef<HTMLInputElement>(null);
  const garmentInputRef = useRef<HTMLInputElement>(null);
  const personPreview = useObjectUrl(uploadedPerson);
  const garmentPreview = useObjectUrl(uploadedGarment);

  useEffect(() => {
    if (search.look && items.some((item) => item.id === search.look)) {
      setSelectedItemId(search.look);
      setUploadedGarment(null);
    }
  }, [search.look, items]);

  const selectedModel = STUDIO_MODELS.find((model) => model.id === selectedModelId) ?? firstModel;
  const selectedItem = items.find((item) => item.id === selectedItemId) ?? firstItem;
  const activeImage = resultImage ?? personPreview ?? selectedModel?.image ?? "";
  const activeGarmentImage = garmentPreview ?? (uploadedGarment ? "" : selectedItem?.image ?? "");

  function readUpload(event: ChangeEvent<HTMLInputElement>, target: "person" | "garment") {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setUploadError("Choose a JPG, PNG, or WebP image under 8 MB.");
      return;
    }

    setUploadError("");
    setGenerationError("");
    setResultImage(null);
    setIsFinalImage(false);
    if (target === "person") {
      setUploadedPerson(file);
      return;
    }
    setUploadedGarment(file);
  }

  function selectModel(modelId: string) {
    setSelectedModelId(modelId);
    setUploadedPerson(null);
    setGenerationError("");
    setResultImage(null);
    setIsFinalImage(false);
  }

  function selectWardrobeItem(itemId: string) {
    setSelectedItemId(itemId);
    setUploadedGarment(null);
    setGenerationError("");
    setUploadError("");
    setResultImage(null);
    setIsFinalImage(false);
  }

  function updateBodySilhouette(value: string) {
    if (!isBodySilhouette(value)) return;
    setBodySilhouette(value);
    setGenerationError("");
    setResultImage(null);
    setIsFinalImage(false);
  }

  function updateScene(value: string) {
    if (!isTryOnScene(value)) return;
    setScene(value);
    setGenerationError("");
    setResultImage(null);
    setIsFinalImage(false);
  }

  async function createTryOn() {
    if (isGenerating) return;
    if (!uploadedPerson && !selectedModel) {
      setGenerationError("Choose a studio model or upload a photo first.");
      return;
    }
    if (!uploadedGarment && !selectedItem) {
      setGenerationError("Choose a wardrobe piece or upload a garment image first.");
      return;
    }

    setIsGenerating(true);
    setGenerationError("");
    setResultImage(null);
    setIsFinalImage(false);

    try {
      const personImage =
        uploadedPerson ??
        (selectedModel ? await assetAsFile(selectedModel.image, `${selectedModel.id}.jpg`) : null);
      const garmentImage =
        uploadedGarment ??
        (selectedItem ? await assetAsFile(selectedItem.image, `${selectedItem.id}.jpg`) : null);

      if (!personImage || !garmentImage) throw new Error("Choose both a person photo and a garment image.");

      const form = new FormData();
      form.append("image[]", personImage, personImage.name);
      form.append("image[]", garmentImage, garmentImage.name);
      form.append("personMode", uploadedPerson ? "face" : "studio-model");
      form.append("bodySilhouette", bodySilhouette);
      form.append("scene", scene);
      form.append("stream", "true");

      if (uploadedGarment) {
        form.append("garmentId", "custom");
        form.append("customCategory", customCategory);
        form.append("customCut", customCut);
        form.append("customFabric", customFabric);
      } else if (selectedItem) {
        if (selectedItem.id.startsWith("imported-")) {
          form.append("garmentId", "imported");
          form.append("importedListing", JSON.stringify({ name: selectedItem.name, category: selectedItem.category, sourceName: selectedItem.sourceName, productUrl: selectedItem.productUrl, ...(selectedItem.price ? { price: selectedItem.price } : {}) }));
        } else form.append("garmentId", selectedItem.id);
      }

      await streamImage("/api/try-on", form, (dataUrl, isFinal) => {
        setResultImage(dataUrl);
        setIsFinalImage(isFinal);
      });
    } catch (error) {
      setResultImage(null);
      setIsFinalImage(false);
      setGenerationError(error instanceof Error ? error.message : "The try-on could not be completed.");
    } finally {
      setIsGenerating(false);
    }
  }

  if (!firstModel || !firstItem) return null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader currentPage="studio" />
      <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-6">
          <div>
            <Link to="/" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft aria-hidden="true" className="size-3.5" />
              Back to the wardrobe
            </Link>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl">The fitting room</h1>
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">A considered look, seen on you.</p>
        </div>

        <div className="grid gap-8 py-7 lg:grid-cols-12 lg:gap-10">
          <section className="lg:col-span-7" aria-label="Try-on preview">
            <div className="relative aspect-[4/5] max-h-[880px] overflow-hidden bg-muted sm:aspect-[5/4] lg:aspect-[4/5]">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={resultImage ? "Generated try-on preview" : "Selected person photo"}
                  className={`h-full w-full object-contain transition-[filter] duration-500 ${
                    resultImage && !isFinalImage ? "blur-2xl" : "blur-0"
                  }`}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Image preview unavailable
                </div>
              )}
              <span className="absolute left-3 top-3 bg-background/90 px-2.5 py-1.5 text-[10px] font-semibold uppercase">
                {resultImage ? (isFinalImage ? "Your fitting" : "Rendering") : uploadedPerson ? "Your photo" : "Studio model"}
              </span>
              {resultImage && isFinalImage ? (
                <Button asChild size="sm" variant="secondary" className="absolute bottom-3 right-3">
                  <a href={resultImage} download="serie-try-on.png">
                    <ArrowDownToLine aria-hidden="true" />
                    Save image
                  </a>
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {activeGarmentImage ? (
                  <img
                    src={activeGarmentImage}
                    alt=""
                    className="aspect-[4/5] size-16 shrink-0 bg-muted object-contain"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {uploadedGarment ? "Uploaded garment" : selectedItem?.productUrl ? "Selected product listing" : "Selected garment"}
                  </p>
                  <p className="mt-1 font-medium leading-5">
                    {uploadedGarment ? uploadedGarment.name : selectedItem?.name ?? "Choose a piece"}
                  </p>
                  {uploadedGarment ? (
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {customCategory} · {customCut} · {customFabric} · No retailer listing attached
                    </p>
                  ) : selectedItem ? (
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {selectedItem.category} · {selectedItem.sourceName ?? "SÉRIE studio capsule"} ·{" "}
                      {selectedItem.price ? `Catalog price ${selectedItem.price}` : "Price not listed"}
                      {selectedItem.sourceName ? " · Retailer price may change" : ""}
                    </p>
                  ) : null}
                </div>
              </div>
              {!uploadedGarment && selectedItem?.productUrl ? (
                <Button asChild size="sm" variant="outline" className="shrink-0">
                  <a href={selectedItem.productUrl} target="_blank" rel="noopener noreferrer">
                    View {selectedItem.sourceName ?? "retailer"} listing
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
              {isGenerating ? (
                <p className="inline-flex items-center gap-2 text-sm text-primary" role="status" aria-live="polite">
                  <span className="size-2 animate-pulse rounded-full bg-primary" />
                  Creating your fitting
                </p>
              ) : null}
            </div>
          </section>

          <section className="space-y-8 lg:col-span-5" aria-label="Choose a person and garment">
            <div>
              <div className="mb-3 flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase text-primary">01 · Person</p>
                  <h2 className="mt-1 font-serif text-2xl">Choose a muse</h2>
                </div>
                {uploadedPerson ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setUploadedPerson(null);
                      setResultImage(null);
                      setIsFinalImage(false);
                    }}
                  >
                    Use a muse
                  </Button>
                ) : null}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STUDIO_MODELS.map((model) => {
                  const isSelected = !uploadedPerson && selectedModelId === model.id;
                  return (
                    <Button
                      key={model.id}
                      type="button"
                      variant={isSelected ? "secondary" : "outline"}
                      aria-pressed={isSelected}
                      aria-label={`${model.name}, ${model.note}`}
                      className={`h-auto min-w-0 flex-col gap-1 p-1 ${isSelected ? "border-primary" : ""}`}
                      onClick={() => selectModel(model.id)}
                    >
                      <span className="relative block aspect-[3/4] w-full overflow-hidden bg-muted">
                        <img src={model.image} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                        {isSelected ? (
                          <span className="absolute bottom-1 right-1 flex size-5 items-center justify-center bg-primary text-primary-foreground">
                            <Check aria-hidden="true" className="size-3" />
                          </span>
                        ) : null}
                      </span>
                      <span className="w-full truncate text-xs font-semibold">{model.name}</span>
                    </Button>
                  );
                })}
              </div>
              <input
                ref={personInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Upload a face photo"
                onChange={(event) => readUpload(event, "person")}
              />
              <Button
                type="button"
                variant="outline"
                className="mt-3 w-full justify-between"
                onClick={() => personInputRef.current?.click()}
              >
                <span className="inline-flex items-center gap-2">
                  <Upload aria-hidden="true" />
                  {uploadedPerson ? uploadedPerson.name : "Upload a face photo"}
                </span>
                <span className="text-xs text-muted-foreground">JPG · PNG · WebP</span>
              </Button>
              <p className="mt-2 text-xs text-muted-foreground">
                Use a clear face photo you have permission to use. The full figure and pose are AI-generated, so body shape may differ. Up to 8 MB.
              </p>
            </div>

            <section
              aria-label="Styling and atmosphere"
              className="space-y-3 border-y border-border py-4"
            >
              <div>
                <p className="text-xs font-semibold uppercase text-primary">02 · Styling</p>
                <h2 className="mt-1 font-serif text-2xl">Shape & setting</h2>
              </div>
              <div className={uploadedPerson ? "grid gap-3 sm:grid-cols-2" : "space-y-3"}>
                {uploadedPerson ? (
                  <label className="block space-y-1.5 text-xs font-medium">
                    Body silhouette
                    <Select
                      value={bodySilhouette}
                      onValueChange={updateBodySilhouette}
                      disabled={isGenerating}
                    >
                      <SelectTrigger aria-label="Body silhouette">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BODY_SILHOUETTES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {BODY_SILHOUETTE_LABELS[value]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                ) : null}
                <label className="block space-y-1.5 text-xs font-medium">
                  Background scene
                  <Select value={scene} onValueChange={updateScene} disabled={isGenerating}>
                    <SelectTrigger aria-label="Background scene">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TRY_ON_SCENES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {SCENE_LABELS[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              </div>
            </section>

            <div>
              <div className="mb-3">
                <p className="text-xs font-semibold uppercase text-primary">03 · Garment</p>
                <h2 className="mt-1 font-serif text-2xl">Choose a piece</h2>
              </div>
              <div className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto pr-1">
                {items.map((item) => {
                  const isSelected = !uploadedGarment && selectedItemId === item.id;
                  return (
                    <Button
                      key={item.id}
                      type="button"
                      variant={isSelected ? "secondary" : "outline"}
                      aria-pressed={isSelected}
                      aria-label={`Select ${item.name}, ${item.category}, ${item.sourceName ?? "SÉRIE studio capsule"}, ${item.price ?? "price not listed"}`}
                      className={`group h-auto min-h-20 min-w-0 justify-start gap-2 rounded-none p-2 text-left ${
                        isSelected ? "border-primary" : "hover:border-primary"
                      }`}
                      onClick={() => selectWardrobeItem(item.id)}
                    >
                      <span className="size-14 shrink-0 overflow-hidden bg-muted">
                        <img src={item.image} alt="" loading="lazy" className="h-full w-full object-contain" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold">{item.name}</span>
                        <span className="mt-1 block truncate text-[10px] text-muted-foreground">
                          {item.category} · {item.sourceName ?? "SÉRIE capsule"}
                        </span>
                        <span className="mt-1 block truncate text-[10px] font-medium">
                          {item.price ?? "Price not listed"}
                        </span>
                      </span>
                    </Button>
                  );
                })}
              </div>

              <input
                ref={garmentInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Upload a garment image"
                onChange={(event) => readUpload(event, "garment")}
              />
              <Button
                type="button"
                variant={uploadedGarment ? "secondary" : "outline"}
                className="mt-3 w-full justify-between"
                onClick={() => garmentInputRef.current?.click()}
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <ImagePlus aria-hidden="true" />
                  <span className="truncate">{uploadedGarment ? uploadedGarment.name : "Upload your own garment"}</span>
                </span>
                <span className="text-xs text-muted-foreground">Image</span>
              </Button>

              {uploadedGarment ? (
                <div className="mt-3 space-y-3 border-t border-border pt-3">
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">Garment category</p>
                    <div className="flex flex-wrap gap-1" role="group" aria-label="Garment category">
                      {(["Dresses", "Eveningwear", "Swimwear"] as const).map((value) => (
                        <Button
                          key={value}
                          type="button"
                          size="sm"
                          variant={customCategory === value ? "secondary" : "ghost"}
                          aria-pressed={customCategory === value}
                          className="rounded-sm px-2"
                          onClick={() => setCustomCategory(value)}
                        >
                          {value}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1.5 text-xs font-medium">
                      Silhouette
                      <Select value={customCut} onValueChange={(value) => isGarmentCut(value) && setCustomCut(value)}>
                        <SelectTrigger aria-label="Garment silhouette">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GARMENT_CUTS.map((value) => (
                            <SelectItem key={value} value={value}>{value}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>
                    <label className="block space-y-1.5 text-xs font-medium">
                      Fabric
                      <Select value={customFabric} onValueChange={(value) => isGarmentFabric(value) && setCustomFabric(value)}>
                        <SelectTrigger aria-label="Garment fabric">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {GARMENT_FABRICS.map((value) => (
                            <SelectItem key={value} value={value}>{value}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">JPG · PNG · WebP · up to 8 MB</p>
                </div>
              ) : null}
            </div>

            {uploadError ? (
              <p className="text-sm text-destructive" role="alert">{uploadError}</p>
            ) : null}
            {generationError ? (
              <p className="border-l-2 border-destructive pl-3 text-sm leading-6 text-destructive" role="alert">
                {generationError}
              </p>
            ) : null}

            <div className="space-y-3 border-t border-border pt-5">
              <Button type="button" size="lg" className="w-full" disabled={isGenerating} onClick={createTryOn}>
                <Sparkles aria-hidden="true" />
                {isGenerating ? "Creating your fitting…" : "Create my fitting"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">Your uploaded images are not saved.</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}