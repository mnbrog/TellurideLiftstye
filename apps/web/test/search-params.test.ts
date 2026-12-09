import { describe, expect, it } from "vitest";
import { filtersFromParams } from "@/lib/search-params";

const areas = [
  { slug: "telluride", name: "Telluride" },
  { slug: "ophir-valley", name: "Ophir Valley" },
];

describe("filtersFromParams", () => {
  it("reads plain English and lets the form's fields win", () => {
    const r = filtersFromParams({ q: "3 bed in Telluride under 2m", area: "ophir-valley" }, areas);
    expect(r.filters).toMatchObject({ minBeds: 3, maxPrice: 2_000_000, area: "ophir-valley" });
    expect(r.explicit).toEqual({ area: "ophir-valley" });
  });

  it("ignores unknown or junk values", () => {
    const r = filtersFromParams(
      { area: "nowhere", type: "Castle", beds: "-2", max: "abc", sort: "random" },
      areas,
    );
    expect(r.filters).toEqual({});
    expect(r.sort).toBe("newest");
  });

  it("caps very long queries", () => {
    expect(filtersFromParams({ q: "x".repeat(5000) }, areas).q).toHaveLength(200);
  });
});
