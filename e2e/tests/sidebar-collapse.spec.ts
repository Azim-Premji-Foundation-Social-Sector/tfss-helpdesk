import { expect, test, usePersona } from "../helpers/fixtures";

usePersona("manager");
test.use({ viewport: { width: 1440, height: 900 } });

test.describe("sidebar collapse, hover and resize", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/helpdesk/tickets");
  });

  test("the collapsed rail opens on hover and folds back on leave", async ({
    page,
  }) => {
    const sidebar = page.locator("nav[data-slot=sidebar]");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.mouse.move(800, 300);
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");

    const rail = (await sidebar.boundingBox())!;
    await page.mouse.move(rail.x + rail.width / 2, rail.y + rail.height / 2);
    await expect(sidebar).toHaveAttribute("data-state", "expanded");

    await page.mouse.move(800, 300);
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
  });

  test("a hover-opened rail can be pinned open", async ({ page }) => {
    const sidebar = page.locator("nav[data-slot=sidebar]");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.mouse.move(800, 300);

    const rail = (await sidebar.boundingBox())!;
    await page.mouse.move(rail.x + rail.width / 2, rail.y + rail.height / 2);
    await page.getByRole("button", { name: "Keep sidebar open" }).click();

    await page.mouse.move(800, 300);
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
  });

  test("dragging the edge resizes and double-click resets", async ({
    page,
  }) => {
    const sidebar = page.locator("nav[data-slot=sidebar]");
    const handle = page.getByRole("separator", { name: "Resize sidebar" });
    const start = (await sidebar.boundingBox())!.width;
    const edge = (await handle.boundingBox())!;

    await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      edge.x + edge.width / 2 + 60,
      edge.y + edge.height / 2,
      {
        steps: 5,
      }
    );
    await page.mouse.up();
    await expect
      .poll(async () => (await sidebar.boundingBox())!.width)
      .toBeCloseTo(start + 60, -1);

    await handle.dblclick();
    await expect
      .poll(async () => (await sidebar.boundingBox())!.width)
      .toBeCloseTo(272, -1);
  });
});

test.describe("top navbar", () => {
  test("the brand menu sits in the navbar, as wide as the open sidebar", async ({
    page,
  }) => {
    await page.goto("/helpdesk/tickets");
    const sidebar = page.locator("nav[data-slot=sidebar]");
    const brand = page.locator("#navbar-brand");

    await expect(brand.getByRole("button")).toBeVisible();
    await expect(sidebar.locator("#navbar-brand")).toHaveCount(0);
    await expect
      .poll(async () => (await brand.boundingBox())!.width)
      .toBeCloseTo((await sidebar.boundingBox())!.width, 0);

    // The page's own header (breadcrumbs, actions) shares the bar
    await expect(
      page.locator("header:has(#navbar-brand) #app-header")
    ).toContainText("Tickets");

    await brand.getByRole("button").click();
    await expect(
      page.getByRole("menuitem", { name: "Settings" })
    ).toBeVisible();
  });
});
