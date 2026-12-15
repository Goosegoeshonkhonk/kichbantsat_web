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
  await page.getByRole("link",{name:/Xem theo kỳ/}).click();
  await expect(tabs.getByText("Lượt người chơi")).toHaveAttribute("aria-current","true");
  await page.getByRole("link",{name:"Quý",exact:true}).click();
  await tabs.getByText("Đánh giá tốt").click();
  await expect(page.getByRole("link",{name:"Quý",exact:true})).toHaveAttribute("aria-current","true");
  await expect(tabs.getByText("Đánh giá tốt")).toHaveAttribute("aria-current","true");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("link",{name:"Trung Quốc",exact:true}).click();
  await expect(tabs).toHaveCount(0);
});
