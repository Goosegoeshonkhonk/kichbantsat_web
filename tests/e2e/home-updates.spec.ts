import { expect,test } from "@playwright/test";

test("about, straight poster and ranking criteria on mobile",async ({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Về chúng tôi",exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Người dẫn chuyện"})).toHaveCount(0);
  const card=page.getByTestId("script-card").first();
  await expect(card.locator("a").first()).toHaveCSS("transform","none");
  await expect(card.locator("a").first()).toHaveCSS("border-top-width","1px");
  await expect(card.locator("img")).toHaveCSS("object-fit","cover");
  const tabs=page.getByRole("navigation",{name:"Xếp hạng theo"});
  await tabs.getByText("Lượt người chơi").click();
  await expect(tabs.getByText("Lượt người chơi")).toHaveAttribute("aria-current","true");
  // With this month's leaders the tab stays on the home page and "Xem theo kỳ" opens the period view;
  // without them the tab already opened it.
  const periods=page.getByRole("link",{name:/Xem theo kỳ/});
  if (await periods.isVisible()) await periods.click();
  await expect(tabs.getByText("Lượt người chơi")).toHaveAttribute("aria-current","true");
  await page.getByRole("link",{name:"Quý",exact:true}).click();
  // Wait for the period to land before switching the criterion, or the second navigation replaces the first.
  await expect(page.getByRole("link",{name:"Quý",exact:true})).toHaveAttribute("aria-current","true");
  await tabs.getByText("Đánh giá tốt").click();
  await expect(page.getByRole("link",{name:"Quý",exact:true})).toHaveAttribute("aria-current","true");
  await expect(tabs.getByText("Đánh giá tốt")).toHaveAttribute("aria-current","true");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("link",{name:"Trung Quốc",exact:true}).click();
  await expect(tabs).toHaveCount(0);
});
