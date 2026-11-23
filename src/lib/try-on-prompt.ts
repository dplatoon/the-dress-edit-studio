export type PersonReferenceMode = "face" | "studio-model";

export type TryOnGarmentDetails = {
  category: string;
  cut: string;
  fabric: string;
  color: string;
};

export function buildTryOnPrompt(
  garment: TryOnGarmentDetails,
  personReferenceMode: PersonReferenceMode,
) {
  const personGuidance =
    personReferenceMode === "face"
      ? "Reference image 1 is a face-only identity reference. Preserve the adult woman's facial identity, facial features, skin tone, and hairstyle. Generate a complete full-body adult figure from head to feet with an AI-created body and natural pose; body shape and proportions are imagined because the reference does not show them. Do not copy clothing from the face photo."
      : "Reference image 1 is a full-body studio model. Preserve her identity, facial features, skin tone, hairstyle, body proportions, pose, and camera angle as closely as possible.";
  const garmentGuidance =
    garment.category === "Swimwear"
      ? "Preserve the swim garment's original coverage, straps, cut, and lining; show it as a tasteful, fully opaque resortwear catalog look with a natural, nonsexual pose."
      : "Keep the garment's original coverage and construction; do not add accessories, logos, or styling that hides its details.";
  const settingGuidance =
    personReferenceMode === "face"
      ? "Use a clean, softly lit studio setting, full-body editorial framing, and no additional people."
      : "Keep the original studio setting and lighting coherent, with full-body editorial framing and no additional people.";

  return [
    "Create a photorealistic luxury fashion catalog photograph showing an adult woman wearing the garment from the references.",
    personGuidance,
    `Reference image 2 is the garment: reproduce its ${garment.color} color, ${garment.cut} silhouette, ${garment.fabric} texture, neckline, seams, straps, hemline, and visible construction accurately.`,
    "Fit the garment naturally to the generated or reference body with believable fabric tension, folds, and drape; preserve authentic skin tones and natural skin texture.",
    garmentGuidance,
    settingGuidance,
  ].join(" ");
}