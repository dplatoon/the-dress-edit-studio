import { describe, expect, it } from "vitest";

import { buildTryOnPrompt } from "@/lib/try-on-prompt";

describe("try-on prompt", () => {
  it("generates a complete figure from a face-only reference", () => {
    const prompt = buildTryOnPrompt(
      { category: "Dresses", cut: "fitted mini dress", fabric: "silk", color: "ruby" },
      "face",
    );

    expect(prompt).toContain("face-only identity reference");
    expect(prompt).toContain("Generate a complete full-body adult figure from head to feet");
    expect(prompt).toContain("body shape and proportions are imagined");
  });

  it("preserves the preset model's full-body reference", () => {
    const prompt = buildTryOnPrompt(
      { category: "Eveningwear", cut: "column gown", fabric: "satin", color: "midnight" },
      "studio-model",
    );

    expect(prompt).toContain("full-body studio model");
    expect(prompt).toContain("body proportions, pose, and camera angle");
  });

  it("keeps bikini coverage and construction guidance for swimwear", () => {
    const prompt = buildTryOnPrompt(
      { category: "Swimwear", cut: "two-piece bikini", fabric: "swim stretch", color: "teal" },
      "face",
    );

    expect(prompt).toContain("two-piece bikini");
    expect(prompt).toContain("Preserve the swim garment's original coverage, straps, cut, and lining");
    expect(prompt).toContain("fully opaque resortwear catalog look");
  });

  it("uses a retailer listing title for identification but gives the product photo priority", () => {
    const prompt = buildTryOnPrompt(
      {
        category: "Dresses",
        listingName: "Celine Ribbed Mini Dress - White",
        retailer: "Fashion Nova",
      },
      "face",
    );

    expect(prompt).toContain("exact product photo for the Fashion Nova listing");
    expect(prompt).toContain("Celine Ribbed Mini Dress - White");
    expect(prompt).toContain("If text and photo disagree, follow the photo.");
    expect(prompt).toContain("Do not substitute, recolor, redesign, add, remove, or omit garment details.");
  });

  it.each([
    ["natural", "balanced, natural adult proportions"],
    ["curvy", "curvy adult silhouette with a softly defined waist"],
    ["athletic", "athletic adult build with natural muscle definition"],
    ["petite", "petite adult stature with proportionate limbs and torso"],
    ["tall", "tall adult stature with naturally elongated lines"],
  ] as const)("uses the %s silhouette for a face reference", (silhouette, guidance) => {
    const prompt = buildTryOnPrompt(
      { category: "Dresses", cut: "fitted mini dress", fabric: "silk", color: "ruby" },
      "face",
      silhouette,
    );

    expect(prompt).toContain(guidance);
  });

  it.each([
    ["studio", "a minimalist studio with a seamless neutral backdrop"],
    ["beach", "a refined beach resort at sunset with soft coastal light"],
    ["gala", "an elegant gala or red-carpet interior with warm ambient light"],
    ["penthouse", "a contemporary urban penthouse at early evening"],
  ] as const)("uses the %s background scene", (scene, guidance) => {
    const prompt = buildTryOnPrompt(
      { category: "Eveningwear", cut: "column gown", fabric: "satin", color: "midnight" },
      "studio-model",
      "natural",
      scene,
    );

    expect(prompt).toContain(guidance);
  });

  it("does not change a preset model's body silhouette", () => {
    const prompt = buildTryOnPrompt(
      { category: "Dresses", cut: "fitted mini dress", fabric: "silk", color: "ruby" },
      "studio-model",
      "curvy",
      "studio",
    );

    expect(prompt).toContain("body proportions, pose, and camera angle");
    expect(prompt).not.toContain("curvy adult silhouette");
  });
});