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
  cut: string;
  fabric: string;
  color: string;
};

export function buildTryOnPrompt(
  garment: TryOnGarmentDetails,
  personReferenceMode: PersonReferenceMode,
  bodySilhouette: BodySilhouette = "natural",
  scene: TryOnScene = "studio",
) {
  const personGuidance =
    personReferenceMode === "face"
      ? "Reference image 1 is a face-only identity reference. Preserve the adult woman's facial identity, facial features, skin tone, and hairstyle. Generate a complete full-body adult figure from head to feet with an AI-created body and natural pose; body shape and proportions are imagined because the reference does not show them. Do not copy clothing from the face photo."
      : "Reference image 1 is a full-body studio model. Preserve her identity, facial features, skin tone, hairstyle, body proportions, pose, and camera angle as closely as possible.";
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
      ? `Set the image in ${sceneGuidance[scene]}; use full-body editorial framing and no additional people.`
      : `Set the image in ${sceneGuidance[scene]} while preserving the model's pose and camera angle; use full-body editorial framing and no additional people.`;

  return [
    "Create a photorealistic luxury fashion catalog photograph showing an adult woman wearing the garment from the references.",
    personGuidance,
    ...(personReferenceMode === "face" ? [silhouetteGuidance[bodySilhouette]] : []),
    `Reference image 2 is the garment: reproduce its ${garment.color} color, ${garment.cut} silhouette, ${garment.fabric} texture, neckline, seams, straps, hemline, and visible construction accurately.`,
    "Fit the garment naturally to the generated or reference body with believable fabric tension, folds, and drape; preserve authentic skin tones and natural skin texture.",
    garmentGuidance,
    settingGuidance,
  ].join(" ");
}