export type PersonReferenceMode = "face" | "studio-model";

export const BODY_SILHOUETTES = ["natural", "curvy", "athletic", "petite", "tall"] as const;
export type BodySilhouette = (typeof BODY_SILHOUETTES)[number];

export const TRY_ON_SCENES = ["studio", "beach", "gala", "penthouse"] as const;
export type TryOnScene = (typeof TRY_ON_SCENES)[number];

export function isBodySilhouette(value: string): value is BodySilhouette {
  return (BODY_SILHOUETTES as readonly string[]).includes(value);
}

export function isTryOnScene(value: string): value is TryOnScene {
  return (TRY_ON_SCENES as readonly string[]).includes(value);
}

export type TryOnGarmentDetails = {
  category: string;
  cut?: string;
  fabric?: string;
  color?: string;
  listingName?: string;
  retailer?: string;
};

export function buildTryOnPrompt(
  garment: TryOnGarmentDetails,
  personReferenceMode: PersonReferenceMode,
  bodySilhouette: BodySilhouette = "natural",
  scene: TryOnScene = "studio",
) {
  const personGuidance =
    personReferenceMode === "face"
      ? "Reference image 1 is a face-only identity reference. Preserve the adult woman's exact facial identity and structure, including face shape, eye shape and spacing, brow arch, nose bridge and tip, lip shape, and facial proportions. Preserve her skin tone and undertone, hairline, hairstyle, hair texture, and hair color. Do not alter her age or ethnic features, and do not beautify, retouch, airbrush, or smooth her face. Keep natural skin texture and realistic lighting. Generate a complete full-body adult figure from head to feet with an AI-created body and natural pose; body shape and proportions are imagined because the reference does not show them. Do not copy clothing from the face photo."
      : "Reference image 1 is a full-body studio model. Preserve her identity, facial features, skin tone, hairstyle, body proportions, pose, and camera angle as closely as possible.";
  const listingGuidance = garment.listingName
    ? `Reference image 2 is the exact product photo for the ${garment.retailer ? `${garment.retailer} ` : ""}listing titled “${garment.listingName}”. Use the listing title and retailer to identify the product, but use the photo as the visual source of truth. If text and photo disagree, follow the photo.`
    : "Reference image 2 is the selected garment photo and the visual source of truth.";
  const knownGarmentDetails = [
    `Garment category: ${garment.category}.`,
    ...(garment.cut ? [`Known silhouette: ${garment.cut}.`] : []),
    ...(garment.fabric ? [`Known fabric: ${garment.fabric}.`] : []),
    ...(garment.color ? [`Known color: ${garment.color}.`] : []),
  ].join(" ");
  const silhouetteGuidance: Record<BodySilhouette, string> = {
    natural: "Use balanced, natural adult proportions without exaggeration.",
    curvy: "Use a curvy adult silhouette with a softly defined waist and natural, balanced fullness; avoid exaggeration.",
    athletic: "Use an athletic adult build with natural muscle definition and balanced proportions.",
    petite: "Use a petite adult stature with proportionate limbs and torso; avoid distortion.",
    tall: "Use a tall adult stature with naturally elongated lines and proportionate limbs.",
  };
  const garmentGuidance =
    garment.category === "Swimwear"
      ? "Preserve the swim garment's original coverage, straps, cut, and lining; show it as a tasteful, fully opaque resortwear catalog look with a natural, nonsexual pose."
      : "Keep the garment's original coverage and construction; do not add accessories, logos, or styling that hides its details.";
  const sceneGuidance: Record<TryOnScene, string> = {
    studio: "a minimalist studio with a seamless neutral backdrop and soft, diffuse lighting",
    beach: "a refined beach resort at sunset with soft coastal light and an understated horizon",
    gala: "an elegant gala or red-carpet interior with warm ambient light and subtle architecture",
    penthouse: "a contemporary urban penthouse at early evening with restrained city lights beyond the windows",
  };
  const settingGuidance =
    personReferenceMode === "face"
      ? `Set only the background in ${sceneGuidance[scene]}; use full-body editorial framing and no additional people. The setting must not change the garment.`
      : `Set only the background in ${sceneGuidance[scene]} while preserving the model's pose and camera angle; use full-body editorial framing and no additional people. The setting must not change the garment.`;

  return [
    "Create a photorealistic luxury fashion catalog photograph showing an adult woman wearing the exact garment in reference image 2. This is a faithful virtual fitting, not a redesign.",
    personGuidance,
    ...(personReferenceMode === "face" ? [silhouetteGuidance[bodySilhouette]] : []),
    listingGuidance,
    knownGarmentDetails,
    "Match every visible product detail in reference image 2: exact color and print, silhouette and length, neckline, sleeves or straps, cutouts, seams, closures, trim, embellishments, texture, and layering. Do not substitute, recolor, redesign, add, remove, or omit garment details. When written details are incomplete or conflict with the image, the product photo takes priority.",
    "Fit the garment naturally to the generated or reference body without changing its design; keep the complete garment clearly visible and do not let hair, hands, accessories, or cropping hide distinguishing details. Preserve authentic skin tones and natural skin texture.",
    garmentGuidance,
    "Priority order: preserve the exact garment first; then the person reference; then the selected scene. Adapt the pose and background around the garment, never the garment around the background.",
    settingGuidance,
  ].join(" ");
}