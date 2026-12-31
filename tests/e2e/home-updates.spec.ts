import { expect,test } from "@playwright/test";

test("about, straight poster and ranking criteria on mobile",async ({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Về chúng tôi",exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Người dẫn chuyện"})).toHaveCount(0);
  const card=page.getByTestId("script-card").first();
  await expect(card.locator("a").first()).toHaveCSS("transform","none");
  // The poster wall frames each cover with a thin line on the scene.
  await expect(card.locator(".scene").first()).toHaveCSS("outline-width","1px");
  // Menu covers keep their own proportions inside the poster frame.
  await expect(card.locator("img")).toHaveCSS("object-fit","contain");
  const tabs=page.getByRole("navigation",{name:"Xếp hạng theo"});
  // Without finished sessions the home page shows the classic chart in place of the criteria tabs.
  if (!(await tabs.count())) {
    await expect(page.getByRole("region",{name:"Kịch bản kinh điển"})).toBeVisible();
    await page.goto("/bang-xep-hang");
  }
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

test("script tickets stay readable in two columns on the narrowest phone",async ({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto("/kich-ban");
  const cards=page.getByTestId("script-card");
  await expect(cards.first()).toBeVisible();
  const problems=await cards.evaluateAll((all)=>all.flatMap((card)=>{
    const box=card.getBoundingClientRect();
    return [...card.querySelectorAll<HTMLElement>("h3,span,strong")].filter((el)=>el.childElementCount===0&&el.textContent?.trim()).flatMap((el)=>{
      const rect=el.getBoundingClientRect();
      const out=[];
      // DESIGN.md: guest text is at least 12px, library cards on phones included.
      if(parseFloat(getComputedStyle(el).fontSize)<12) out.push("small: "+el.textContent);
      if(rect.left<box.left-1||rect.right>box.right+1) out.push("overflow: "+el.textContent);
      return out;
    });
  }));
  expect(problems).toEqual([]);
  const [first,second]=await cards.evaluateAll((all)=>all.slice(0,2).map((card)=>card.getBoundingClientRect().top));
  expect(second).toBe(first);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a script page rates difficulty out of seven stars, like the shop's posters", async ({ page }) => {
  for (const [slug, stars] of [["nien-luan", "5/7"], ["ly-luan-hu-cau", "6/7"]]) {
    await page.goto(`/kich-ban/${slug}`);
    await expect(page.locator("dt", { hasText: "Độ khó" }).locator("xpath=following-sibling::dd")).toHaveText(stars);
  }
});
