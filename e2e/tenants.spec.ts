import { expect, test } from "@playwright/test";

const shared = (host: string) => `http://${host}:3100`;
const standalone = "http://localhost:3101";

/**
 * Nav pages still being built in this milestone. Prefetching them 404s; each
 * one comes off this list as its page lands.
 */
const NOT_BUILT_YET = ["/areas", "/buying", "/selling", "/team", "/about", "/contact"];
const isPendingRoute = (text: string) =>
  NOT_BUILT_YET.some((r) => text.includes(`:3100${r}?_rsc=`) || text.includes(`:3101${r}?_rsc=`));

const tenants = [
  { slug: "jw-group", heading: "Telluride real estate", theme: "editorial" },
  { slug: "ouray-demo", heading: "Homes for sale in Ouray", theme: "modern" },
] as const;

test.describe("shared mode: the host picks the realtor", () => {
  for (const t of tenants) {
    test(`${t.slug}.localhost renders ${t.slug}`, async ({ page }, testInfo) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on(
        "console",
        (m) =>
          m.type() === "error" &&
          !isPendingRoute(m.location().url) &&
          errors.push(`${m.text()} ${m.location().url}`),
      );

      await page.goto(shared(`${t.slug}.localhost`));
      await expect(page.locator("html")).toHaveAttribute("data-tenant", t.slug);
      await expect(page.locator("html")).toHaveAttribute("data-theme", t.theme);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.heading);
      await expect(page.getByTestId("idx-disclaimer")).toBeVisible();

      await page.screenshot({
        path: `test-results/screens/${t.slug}-${testInfo.project.name}.png`,
        fullPage: true,
      });
      expect(errors).toEqual([]);
    });
  }

  test("a domain from TENANT_DOMAINS maps to its realtor", async ({ request }) => {
    const res = await request.get(`${shared("127.0.0.1")}/api/health`);
    expect(await res.json()).toEqual({ ok: true, tenant: "jw-group", mode: "shared" });
  });

  test("an unknown host gets a 404, and a spoofed tenant header is ignored", async ({
    request,
  }) => {
    const res = await request.get(`${shared("localhost")}/api/health`, {
      headers: { "x-tenant-slug": "jw-group" },
    });
    expect(res.status()).toBe(404);
  });

  test("JW Group's logos load in the header, home page and footer", async ({ page }) => {
    await page.goto(shared("jw-group.localhost"));
    for (const name of [
      "JW Group",
      "JW Group with Telluride Properties, an exclusive affiliate of Forbes Global Properties",
      "JW Group, Telluride Properties and Forbes Global Properties",
    ]) {
      const img = page.getByRole("img", { name, exact: true });
      await img.scrollIntoViewIfNeeded(); // the footer logo loads lazily
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete)).toBe(true);
      expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(
        true,
      );
    }
  });

  test("the phone call button is a real tel: link with a 44px target", async ({ page }) => {
    await page.goto(shared("jw-group.localhost"));
    const call = page.getByRole("link", { name: /^Call / });
    await expect(call).toHaveAttribute("href", "tel:+19707081495");
    const box = await call.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

test.describe("standalone mode: TENANT_DEFAULT serves one realtor", () => {
  test("any host renders ouray-demo", async ({ page }) => {
    await page.goto(standalone);
    await expect(page.locator("html")).toHaveAttribute("data-tenant", "ouray-demo");
    await expect(page.locator("html")).toHaveAttribute("data-deploy-mode", "standalone");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Homes for sale in Ouray");
  });

  test("another realtor's host still gets ouray-demo", async ({ request }) => {
    const res = await request.get(`${standalone}/api/health`, {
      headers: { host: "jw-group.localhost:3101" },
    });
    expect(await res.json()).toEqual({ ok: true, tenant: "ouray-demo", mode: "standalone" });
  });
});
