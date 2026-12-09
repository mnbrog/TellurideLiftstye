import { expect, test } from "@playwright/test";

const jw = "http://jw-group.localhost:3100";

test.describe("search", () => {
  test("filters update the results and a shareable URL", async ({ page }, testInfo) => {
    await page.goto(`${jw}/search`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Homes for sale");
    const cards = page.locator("[data-listing-id]");
    await expect(cards.first()).toBeVisible();
    await expect(cards.first().getByTestId("listing-attribution")).toContainText(
      "Listing courtesy of",
    );
    await expect(page.getByTestId("idx-disclaimer")).toBeVisible();
    await page.locator("form[role=search][data-ready]").waitFor();

    if (testInfo.project.name === "phone")
      await page.getByRole("button", { name: /^Filters/ }).click();
    await page.locator(".filter-segmented").getByText("Condos", { exact: true }).click();
    await expect(page).toHaveURL(/[?&]type=condo/);
    await expect(page.getByRole("link", { name: "Remove filter: Condos" })).toBeVisible();
    for (const label of await page.locator("[data-listing-id] .eyebrow").allTextContents()) {
      expect(label.trim().toLowerCase()).toBe("condo");
    }
  });

  test("a shared URL restores the search, and an impossible one explains itself", async ({
    page,
  }) => {
    await page.goto(`${jw}/search?type=land&acres=2`);
    await expect(page.getByRole("link", { name: "Remove filter: Land" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Remove filter: 2+ acres" })).toBeVisible();

    await page.goto(`${jw}/search?min=30000000&max=250000`);
    await expect(page.getByText("No homes match all of these filters")).toBeVisible();
    await expect(page.getByRole("link", { name: "Show all homes" })).toHaveAttribute(
      "href",
      "/search",
    );
  });

  test("phones don't download the map until it's opened", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "phone", "the map pane is always visible on desktop");
    await page.goto(`${jw}/search`);
    await page.waitForLoadState("networkidle");
    await expect(page.locator(".maplibregl-canvas")).toHaveCount(0);
    // Only now does the browser fetch the map code (a new script chunk).
    const scripts: string[] = [];
    page.on("request", (r) => r.resourceType() === "script" && scripts.push(r.url()));
    await page.getByRole("button", { name: "Map" }).click();
    await expect.poll(() => scripts.length).toBeGreaterThan(0);
    await expect(page.locator(".maplibregl-canvas")).toHaveCount(1);
    await expect(page.getByRole("region", { name: /Map of the results/ })).toBeVisible();
  });
});

test.describe("listing page", () => {
  test("shows facts, attribution, structured data and the photo viewer", async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => {
      // Chrome skips the photo morph (and says so) when a loaded test machine
      // takes over 4 s to render; the navigation itself still completes.
      if (!/Transition was aborted because of timeout/.test(e.message)) errors.push(e.message);
    });
    await page.goto(`${jw}/search?type=home`);
    await page.locator("[data-listing-id] h3 a").first().click();
    await expect(page).toHaveURL(/\/homes\/S\d+\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("listing-attribution").first()).toBeVisible();
    await expect(page.getByText("This is a sample listing.")).toBeVisible();

    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = ld.map((t) => JSON.parse(t)["@type"]);
    expect(types).toContain("RealEstateAgent");
    expect(types).toContain("RealEstateListing");

    await page.getByRole("button", { name: /\d+ photos/ }).click();
    const viewer = page.getByRole("dialog", { name: /^Photos of/ });
    await expect(viewer).toBeVisible();
    await expect(page).toHaveURL(/#photo-1$/);
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();

    await page.screenshot({
      path: `test-results/screens/listing-${testInfo.project.name}.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });

  test("a partial URL redirects to the listing's canonical address", async ({ page }) => {
    await page.goto(`${jw}/search`);
    const href = (await page.locator("[data-listing-id] h3 a").first().getAttribute("href"))!;
    const mls = href.split("/")[2];
    await page.goto(`${jw}/homes/${mls}`);
    await expect(page).toHaveURL(`${jw}${href}`);
  });

  test("the inquiry form checks what's missing, then thanks the person", async ({ page }) => {
    await page.goto(`${jw}/search?type=home`);
    await page.locator("[data-listing-id] h3 a").first().click();
    const form = page.locator("#inquire");
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByText("Please add your name.")).toBeVisible();
    await form.getByLabel("Name", { exact: true }).fill("Test Person");
    await form.getByLabel("Email", { exact: true }).fill("test@example.com");
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByRole("status")).toContainText("Thank you");
  });
});

test.describe("areas", () => {
  test("the index lists every area, and each guide shows its homes", async ({ page }) => {
    await page.goto(`${jw}/areas`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Where to live around Telluride",
    );
    await expect(page.getByRole("link", { name: "Mountain Village Core" })).toBeVisible();
    expect(await page.locator("main article").count()).toBe(14);

    await page.getByRole("link", { name: "Lawson Hill", exact: true }).click();
    await expect(page).toHaveURL(/\/areas\/lawson-hill$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lawson Hill");
    await expect(page.getByRole("heading", { name: "The market now" })).toBeVisible();
    await expect(page.getByTestId("listing-attribution").first()).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.map((t) => JSON.parse(t)["@type"])).toContain("Place");
  });

  test("an unknown area is a 404", async ({ request }) => {
    // Node can't resolve *.localhost; 127.0.0.1 maps to jw-group in e2e.
    const res = await request.get("http://127.0.0.1:3100/areas/nowhere");
    expect(res.status()).toBe(404);
  });
});

test.describe("team", () => {
  test("the team page links to each profile, with contact and a form", async ({ page }) => {
    await page.goto(`${jw}/team`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "The people you will work with",
    );
    expect(await page.locator("main article").count()).toBe(6);

    await page.getByRole("link", { name: "Ben Jackson" }).click();
    await expect(page).toHaveURL(/\/team\/ben-jackson$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ben Jackson");
    await expect(page.getByText("FA040006150")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Talk to Ben" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send to Ben" })).toBeVisible();
    await expect(page.getByTestId("listing-attribution").first()).toBeAttached();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.map((t) => JSON.parse(t)["@type"])).toContain("Person");
  });

  test("an unknown team member is a 404", async ({ request }) => {
    const res = await request.get("http://127.0.0.1:3100/team/nobody");
    expect(res.status()).toBe(404);
  });
});

test.describe("buying and selling", () => {
  test("the buying guide has the steps, a working calculator and a form", async ({ page }) => {
    await page.goto(`${jw}/buying`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Buying in Telluride");
    await expect(page.getByRole("heading", { name: "How buying works" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Buying a second home" })).toBeVisible();

    const monthly = page
      .getByText("Estimated monthly cost")
      .locator("xpath=following-sibling::p[1]");
    const before = await monthly.textContent();
    await page.getByLabel("Home price").fill("1000000");
    await expect(monthly).not.toHaveText(before ?? "");
    await expect(page.getByText("$1,000,000", { exact: true })).toBeVisible();

    await expect(page.locator("#talk").getByRole("button", { name: "Send" })).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.map((t) => JSON.parse(t)["@type"])).toContain("FAQPage");
  });

  test("the selling guide takes a valuation request", async ({ page }) => {
    await page.goto(`${jw}/selling`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Selling in Telluride");
    await expect(page.getByRole("heading", { name: "How we market your home" })).toBeVisible();
    const form = page.locator("#valuation");
    await form.getByLabel("Name", { exact: true }).fill("Test Seller");
    await form.getByLabel("Email", { exact: true }).fill("seller@example.com");
    await form.getByLabel("Property address").fill("100 Main St");
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Ask for a valuation" }).click();
    await expect(form.getByRole("status")).toContainText("start on your valuation");
  });
});

test.describe("about", () => {
  test("tells the story, with values, press, clients and the office map", async ({ page }) => {
    await page.goto(`${jw}/about`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Forty years of knowing Telluride",
    );
    await expect(page.getByText("Figures reported by JW Group.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Communication" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "In the press" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What clients say" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Meet everyone" })).toHaveAttribute(
      "href",
      "/team",
    );
    const map = page.getByRole("region", { name: /Map of the .* office/ });
    await map.scrollIntoViewIfNeeded();
    await expect(map.locator("canvas")).toBeVisible({ timeout: 15000 });
  });
});

test.describe("contact", () => {
  test("a link from another page fills in what it's about", async ({ page }) => {
    await page.goto(`${jw}/areas/lawson-hill`);
    await page.getByRole("link", { name: "Ask about Lawson Hill" }).click();
    await expect(page).toHaveURL(/\/contact\?about=Lawson(%20|\+)Hill$/);
    await expect(page.getByLabel(/^Message/)).toHaveValue(
      "I'd like to know more about Lawson Hill.",
    );
    await expect(page.getByRole("link", { name: "(970) 708-1495" }).last()).toHaveAttribute(
      "href",
      /^tel:/,
    );
    const map = page.getByRole("region", { name: /Map of the .* office/ });
    await map.scrollIntoViewIfNeeded();
    await expect(map.locator("canvas")).toBeVisible({ timeout: 15000 });
  });
});
