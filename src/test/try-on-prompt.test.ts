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
});