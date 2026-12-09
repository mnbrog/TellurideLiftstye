import { describe, expect, it } from "vitest";
import { themePresetNames } from "@realtor/config";
import { mix, presets, themeCssVars } from "../src/index.ts";

describe("theme presets", () => {
  it("has a preset for every name the config schema allows", () => {
    for (const name of themePresetNames) expect(presets[name].name).toBe(name);
  });

  it("puts tenant colors on top of the preset", () => {
    const vars = themeCssVars({
      preset: "modern",
      colors: { ink: "#111111", accent: "#225588", paper: "#fafafa" },
      fonts: { heading: "Georgia, serif" },
    });
    expect(vars["--t-color-accent"]).toBe("#225588");
    expect(vars["--t-font-heading"]).toBe("Georgia, serif");
    expect(vars["--t-font-body"]).toBe(presets.modern.fonts.body);
    expect(vars["--t-radius"]).toBe(presets.modern.radius);
  });

  it("mixes colors", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mix("#123456", "#abcdef", 0)).toBe("#123456");
  });
});
