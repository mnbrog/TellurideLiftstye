import { expect, test } from "@playwright/test";

const jw = "http://jw-group.localhost:3100";

test.describe("JW Group first draft", () => {
  test("home shows new listings that link to listing pages", async ({ page }) => {
    await page.goto(jw);
    await expect(page.getByTestId("preview-notice")).toBeVisible();
    const cards = page.locator("article");
    await expect(cards).toHaveCount(6);
    await expect(cards.first().getByTestId("listing-attribution")).toContainText("MLS® #");
    await cards.first().getByRole("link").first().click();
    await expect(page).toHaveURL(/\/homes\//);
    await expect(page.getByRole("heading", { level: 2, name: "Request a showing" })).toBeVisible();
  });

  test("plain-English search filters the results and keeps the URL shareable", async ({ page }) => {
    await page.goto(jw);
    await page
      .getByRole("searchbox", { name: "Search homes" })
      .fill("condo in Mountain Village Core");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/search\?q=condo/);
    await expect(page.getByTestId("result-summary")).toContainText(
      "Condo · in Mountain Village Core",
    );
    for (const text of await page.locator("article").allInnerTexts()) expect(text).toMatch(/bed/);
    await expect(page.getByRole("combobox", { name: "Area" })).toHaveValue("");
  });

  test("filters from the form work without text", async ({ page }) => {
    await page.goto(`${jw}/search?type=Land`);
    const summary = page.getByTestId("result-summary");
    await expect(summary).toContainText("Land");
    await expect(page.locator("article").first()).toContainText("acres");
  });

  test("a hidden address never shows, even in the URL", async ({ page }) => {
    await page.goto(`${jw}/search?area=ophir-valley`);
    const card = page.locator("article", { hasText: "Address withheld" }).first();
    await expect(card).toBeVisible();
    const href = await card.getByRole("link").first().getAttribute("href");
    expect(href).not.toMatch(/draft-gulch/);
    await page.goto(`${jw}${href}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Address withheld");
    await expect(page.getByText("Approximate location")).toBeVisible();
  });

  test("an old listing slug redirects to the current one", async ({ page }) => {
    await page.goto(`${jw}/homes/S4001/old-name`);
    await expect(page).toHaveURL(/\/homes\/S4001\/118-sample-spur-ln-telluride$/);
  });

  test("team page links to each person's bio", async ({ page }) => {
    await page.goto(`${jw}/team`);
    await expect(page.getByText("License FA040006150")).toBeVisible();
    await page.getByRole("link", { name: /Ben Jackson/ }).click();
    await expect(page).toHaveURL(/\/team\/ben-jackson$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ben Jackson");
    await expect(page.getByText("Freewheelin' Bike & Board")).toBeVisible();
    await expect(page.getByRole("link", { name: "(970) 708-1495" }).first()).toBeVisible();
  });

  test("area pages show the guide and that area's homes", async ({ page }) => {
    await page.goto(`${jw}/areas`);
    await page.getByRole("link", { name: /Lawson Hill/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lawson Hill");
    await expect(page.getByText("developed in 1992")).toBeVisible();
    await expect(page.locator("article").first()).toContainText("Lawson");
  });

  test("an area without a guide still lists homes, and unknown areas 404", async ({
    page,
    request,
  }) => {
    await page.goto(`${jw}/areas/ridgway`);
    await expect(
      page.getByRole("heading", { level: 2, name: "Homes for sale in Ridgway" }),
    ).toBeVisible();
    const res = await request.get("http://localhost:3100/areas/atlantis", {
      headers: { host: "jw-group.localhost:3100" },
    });
    expect(res.status()).toBe(404);
  });

  test("the contact form explains errors, then thanks the visitor", async ({ page }) => {
    await page.goto(`${jw}/contact`);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Please add your name.")).toBeVisible();
    await expect(page.getByText("Please agree to be contacted")).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("Pat Visitor");
    await page.getByRole("textbox", { name: "Email" }).fill("pat@example.com");
    await page.getByLabel("I agree to be contacted").check();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("status")).toContainText("Thank you, Pat Visitor.");
  });

  test("an unknown listing is a 404", async ({ request }) => {
    const res = await request.get(`http://localhost:3100/homes/NOPE/x`, {
      headers: { host: "jw-group.localhost:3100" },
    });
    expect(res.status()).toBe(404);
  });
});
