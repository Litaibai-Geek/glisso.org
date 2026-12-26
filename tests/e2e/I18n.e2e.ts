import { expect, test } from "@playwright/test"

test.describe("I18n", () => {
  test("switches to a lower-case localized path", async ({ page }) => {
    await page.goto("/")

    const localeSwitcher = page.getByRole("combobox")
    await localeSwitcher.selectOption("zh-tw")

    await expect(page).toHaveURL(/\/zh-tw\/$/u)
    await expect(localeSwitcher).toHaveValue("zh-tw")
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/u,
    )
  })

  test("uses English at the root after switching languages", async ({ page }) => {
    await page.goto("/")

    await page.getByRole("combobox").selectOption("zh-tw")
    await expect(page).toHaveURL(/\/zh-tw\/$/u)

    await page.goto("/")

    await expect(page).toHaveURL(/\/$/u)
    await expect(page.getByRole("combobox")).toHaveValue("en")
  })

  test("localizes footer content for Traditional Chinese", async ({ page }) => {
    await page.goto("/zh-tw/")

    const footer = page.getByRole("contentinfo")
    await expect(footer).toContainText("指南")
    await expect(footer).toContainText("聯絡我們")
    await expect(footer).not.toContainText("Cookie settings")
  })

  test("renders localized sample content for Traditional Chinese", async ({
    page,
  }) => {
    await page.goto("/zh-tw/getting-started/")

    await expect(
      page.getByRole("heading", { name: "開始使用", exact: true }),
    ).toBeVisible()
    await page.getByRole("link", { name: "範本內容檢查清單" }).click()
    await expect(page).toHaveURL(
      /\/zh-tw\/getting-started\/template-content-checklist\/$/u,
    )
    await expect(
      page.getByRole("heading", { name: "範本內容檢查清單" }),
    ).toBeVisible()
  })
})
