import { expect, test } from "@playwright/test"

test.describe("Sanity", () => {
  test("renders the starter homepage", async ({ page }) => {
    await page.goto("/")

    await expect(
      page.getByRole("heading", { name: "Your site is ready to customize" }),
    ).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/u,
    )
  })

  test("navigates to the about page", async ({ page }) => {
    await page.goto("/")

    await page.getByRole("link", { name: "About" }).click()

    await expect(page).toHaveURL(/\/about\/$/u)
    await expect(
      page.getByRole("heading", { name: "About Game Guide" }),
    ).toBeVisible()
  })

  test("renders a sample section page", async ({ page }) => {
    await page.goto("/getting-started/")

    await expect(
      page.getByRole("heading", { name: "Getting started", exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Template content checklist" }),
    ).toBeVisible()
  })

  test("renders a sample article with metadata and related content", async ({
    page,
  }) => {
    await page.goto("/testing-reference/article-metadata-preview/")

    await expect(
      page.getByRole("heading", { name: "Article metadata preview" }),
    ).toBeVisible()
    await expect(page.getByText("By Template editor")).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Sources" }),
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "Related content preview" }),
    ).toBeVisible()
  })
})
