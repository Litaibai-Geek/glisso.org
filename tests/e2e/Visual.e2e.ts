import { expect, takeSnapshot, test } from "@chromatic-com/playwright"

test.describe("Visual testing", () => {
  test("captures the starter homepage", async ({ page }, testInfo) => {
    await page.goto("/")

    await expect(
      page.getByRole("heading", { name: "Your site is ready to customize" }),
    ).toBeVisible()
    await takeSnapshot(page, testInfo)
  })

  test("captures the about page", async ({ page }, testInfo) => {
    await page.goto("/about/")

    await expect(
      page.getByRole("heading", { name: "About Game Guide" }),
    ).toBeVisible()
    await takeSnapshot(page, testInfo)
  })

  test("captures the localized fallback page", async ({ page }, testInfo) => {
    await page.goto("/fr/")

    await expect(
      page.getByRole("heading", {
        name: "Votre site est prêt à personnaliser",
      }),
    ).toBeVisible()
    await takeSnapshot(page, testInfo)
  })
})
