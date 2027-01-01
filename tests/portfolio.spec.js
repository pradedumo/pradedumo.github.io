const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const issues = [];
  errors.set(page, issues);
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("response", (r) => {
    if (r.url().startsWith("http://127.") && r.status() >= 400)
      issues.push(r.url());
  });
  await page.route("https://**/*", (r) => r.abort());
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));
for (const route of ["/qa/", "/creative/"]) {
  test(
    route + " hero, work, contact, anchors and files",
    async ({ page, request }) => {
      await page.goto(route);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator(".hero a")).toHaveCount(2);
      await expect(page.locator(".hero .go")).toBeInViewport({ ratio: 0.98 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      const missing = await page.evaluate(() =>
        Array.from(document.links)
          .filter(
            (a) =>
              a.getAttribute("href")?.startsWith("#") &&
              !document.getElementById(a.hash.slice(1)),
          )
          .map((a) => a.hash),
      );
      expect(missing).toEqual([]);
      const paths = await page.evaluate(() => [
        ...new Set(
          [
            ...document.querySelectorAll(
              "a[href],img[src],script[src],source[src],track[src],link[rel=stylesheet],video[data-poster]",
            ),
          ]
            .map(
              (e) =>
                new URL(e.dataset.poster || e.href || e.src, location.href),
            )
            .filter((u) => u.origin === location.origin && !u.hash)
            .map((u) => u.pathname),
        ),
      ]);
      for (const url of paths)
        expect((await request.head(url)).status(), url).toBe(200);
      for (const pdf of ["creative-resume", "paul-dedumo-qa-resume"]) {
        const r = await request.get("/media/" + pdf + ".pdf");
        expect((await r.body()).subarray(0, 4).toString()).toBe("%PDF");
      }
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
        "href",
        "https://pradedumo.github.io" + route,
      );
      const social = new URL(
        await page.locator('meta[property="og:image"]').getAttribute("content"),
      );
      expect((await request.head(social.pathname)).status()).toBe(200);
      await page.locator(".hero .go").click();
      await expect(page).toHaveURL(
        new RegExp(route === "/creative/" ? "#video$" : "#work$"),
      );
      await expect(page.locator(".direct")).toHaveAttribute(
        "href",
        "mailto:pauldedumo@gmail.com",
      );
      await expect(page.locator("body")).not.toContainText("@gmail.com");
    },
  );
  test(route + " expanded content and accessibility", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await page
      .locator(".more")
      .evaluateAll((list) => list.forEach((el) => (el.open = true)));
    await expect(page.locator(".hero .motion")).toBeHidden();
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
    for (const width of [320, 360, 768, 1440]) {
      await page.setViewportSize({ width, height: 740 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    }
  });
}
test("draft review, category reset, edit, privacy and copy fallback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/qa/");
  const el = (s) => page.locator(s).first(),
    click = (s) => el(s).click(),
    next = () => click(".next");
  await click(".inquiry summary");
  await click("[name=Need]");
  await next();
  await el("[name=Product]").fill("old");
  await next();
  await click("[name=When]");
  await next();
  await el("[name=Name]").fill("TestVisitor");
  await next();
  await click(".edit");
  await page.locator("[name=Need]").nth(1).click();
  await next();
  await expect(el("[name=Product]")).toHaveValue("");
  await expect(page.locator("[name=When]:checked")).toHaveCount(0);
  await el("[name=Product]").fill("sample & details");
  await next();
  await next();
  await next();
  await expect(el(".mail")).toHaveAttribute(
    "href",
    /^mailto:pauldedumo@gmail\.com\?.*sample%20%26%20details/,
  );
  await expect(el(".review textarea")).toHaveValue(/TestVisitor/);
  await click('[data-step="1"]');
  await el("[name=Product]").fill(" ");
  await next();
  await expect(el(".notice")).not.toBeEmpty();
  expect(
    await page.evaluate(() => JSON.stringify(sessionStorage)),
  ).not.toContain("TestVisitor");
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await click(".fallback summary");
  await click(".copy-address");
  await expect(el(".fallback input")).toHaveValue("pauldedumo@gmail.com");
});
test("video source, captions and navigation", async ({ page }, info) => {
  await page.goto("/creative/#video");
  const mobile = info.project.name.endsWith("mobile"),
    v = page.locator(".spots video").first();
  await expect
    .poll(() => v.evaluate((el) => el.currentSrc))
    .toContain(mobile ? "blinds-720.mp4" : "blinds.mp4");
  await v.evaluate((el) => (el.textTracks[0].mode = "hidden"));
  await expect
    .poll(() => v.evaluate((el) => el.textTracks[0].cues?.length))
    .toBeGreaterThan(0);
  if (mobile) {
    await page.locator(".ad-nav button").last().click();
    await expect(page.locator(".ad-nav span")).toContainText("Block heels");
  }
});
test("visible content with scripts disabled", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(baseURL);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".direct")).toBeVisible();
  await page.close();
});

for (const route of ["/", "/qa/", "/creative/"]) {
  test(
    route + " FAQ remains tappable at the bottom of the screen",
    async ({ page }, info) => {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const question = page.locator(".faq summary").first();
      await question.evaluate((el) => {
        const r = el.getBoundingClientRect();
        scrollBy({
          top: r.top + r.height / 2 - (innerHeight - 36),
          behavior: "instant",
        });
      });
      await expect(page.locator(".dock")).not.toHaveClass(/\bon\b/);
      const point = await question.evaluate((el) => {
        const r = el.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2;
        return { x, y, hit: el.contains(document.elementFromPoint(x, y)) };
      });
      expect(point.hit).toBeTruthy();
      if (info.project.use.hasTouch)
        await page.touchscreen.tap(point.x, point.y);
      else await page.mouse.click(point.x, point.y);
      await expect(page.locator(".faq details").first()).toHaveAttribute(
        "open",
        "",
      );
      expect(new URL(page.url()).hash).toBe("");
    },
  );
  test(
    route + " contact choices and audience-specific draft",
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(route);
      if (route !== "/") await page.locator(".inquiry summary").click();
      const needs = page.locator("[name=Need]");
      const values = await needs.evaluateAll((list) =>
        list.map((x) => x.value),
      );
      const creative = route === "/creative/";
      expect(values[0]).toBe(
        creative
          ? "A few ads to test"
          : route === "/"
            ? "Full-time QA role"
            : "Discuss a QA position",
      );
      expect(
        values.includes(
          route === "/" ? "Test automation" : "QA automation project",
        ),
      ).toBe(!creative);
      expect(values.includes(route === "/" ? "AI video ads" : "One ad")).toBe(
        route !== "/qa/",
      );
      if (route === "/qa/") {
        await expect(page.locator("#code .reach")).toHaveAttribute(
          "href",
          /^mailto:pauldedumo@gmail\.com\?subject=QA%20position/,
        );
      }
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 640 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBeTruthy();
      }
      await needs.first().click();
      const next = () => page.locator("#brief .next").click();
      await next();
      await expect(page.locator("fieldset.now legend")).toContainText(
        creative ? "What do you want to test" : "What role are you hiring for",
      );
      const detail = "Product or role https://example.org/info?a=1&b=2";
      await page.locator("[name=Product]").fill(detail);
      if (route !== "/") await next();
      await next();
      await page.locator("[name=Name]").fill("Visitor");
      await next();
      const href = new URL(await page.locator(".mail").getAttribute("href"));
      expect(href.searchParams.get("subject")).toBe(values[0]);
      expect(href.searchParams.get("body")).toContain(detail);
    },
  );
}
test("Concept C homepage, gallery, contact and accessibility", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("meta[name=robots][content*=noindex]")).toHaveCount(
    0,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const buttons = page.locator(".hero > .in a");
  await expect(buttons).toHaveCount(2);
  for (const a of await buttons.all())
    await expect(a).toBeInViewport({ ratio: 0.98 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
  ).toEqual([]);
  await buttons.first().click();
  await expect(page.locator("#qa-sample")).toBeInViewport();
  await page.locator("#qa-sample").click();
  await expect(page.locator("#qa-sample")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await buttons.last().click();
  await expect(page.locator("#first-ad")).toBeInViewport();
  await page.locator("#first-ad").click();
  await expect(page.locator("#screening track")).toHaveAttribute(
    "src",
    "media/heels.vtt",
  );
  await page.locator("#screening button").click();
  await page.locator(".revealSamples").click();
  await expect(page.locator("#extraWork")).not.toHaveAttribute("inert", "");
  await expect(page.locator(".sample")).toHaveCount(6);
  if (info.project.name.endsWith("mobile")) {
    await page.locator(".compactNav").click();
    await expect(page.locator("#dockLinks a")).toHaveCount(3);
    await page.locator('#dockLinks a[href="#experience"]').click();
    await expect(page.locator("#experience")).toBeInViewport();
    await expect(page.locator(".dk-call")).toHaveAttribute(
      "href",
      "mailto:pauldedumo@gmail.com",
    );
  }
  await expect(page.locator(".close .big")).toHaveAttribute(
    "href",
    "mailto:pauldedumo@gmail.com",
  );
});

test("FAQ links open the review checklist and brief", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#faq");
  const questions = page.locator("#faq summary");
  for (let i = 0; i < 5; i++) {
    await questions.nth(i).click();
    const action = page.locator("#faq details[open] .faq-action");
    await expect(action).toBeVisible();
    expect(
      await action.evaluate(
        (el) => el.getBoundingClientRect().right <= innerWidth,
      ),
    ).toBeTruthy();
    if (i < 3) continue;
    await action.click();
    const panel = page.locator(i === 3 ? "#video-review" : "#project-brief");
    await expect(panel).toBeInViewport();
    await expect(panel).toBeFocused();
  }
});

test("Quality demo, live checks and six inquiry choices", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#video-review");
  await page.locator("#spot").click();
  await expect(page.locator("#clue")).toContainText("handset");
  await page.locator("#spot").click();
  await expect(page.locator("#spot")).toHaveAttribute("aria-pressed", "false");
  await page.locator("#pick").scrollIntoViewIfNeeded();
  await page.selectOption("#pick", "page");
  await expect(page.locator("#runs-note")).toContainText("5 of 5 passed");
  await page.selectOption("#pick", "ad");
  await expect(page.locator("#runs li")).toHaveCount(5);
  await expect(page.locator("#brief .now [name=Need]")).toHaveCount(6);
  await expect(page.locator("footer a")).toHaveCount(3);
  for (const label of ["LinkedIn", "Email", "WhatsApp"])
    await expect(
      page.locator("footer").getByRole("link", { name: label, exact: true }),
    ).toBeVisible();
});

test("Experience groups roles and loads the tool icons", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#experience");
  const group = page.locator(".company-group");
  await group.locator("summary").click();
  await expect(group.locator(".role-dates")).toHaveText([
    "2023–2024",
    "2019–2023",
    "2016–2019",
  ]);
  const icons = page.locator(".tool-list img");
  await expect(icons).toHaveCount(19);
  await page.locator(".tool-list").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      icons.evaluateAll(
        (list) => list.filter((i) => i.naturalWidth > 0).length,
      ),
    )
    .toBe(19);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 840 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  await group.locator("summary").click();
  await expect(group.locator("ol")).toBeHidden();
});

test("Brief advances on choices and supports Back and reselect", async ({
  page,
}) => {
  await page.goto("/#project-brief");
  // Wait for the incoming panel and mobile scroll before the next touch.
  const step = async (n) => {
    const panel = page.locator('#brief[data-step="' + n + '"] fieldset.now');
    await expect(panel).toBeVisible();
    await panel.evaluate(async (el) => {
      el.scrollIntoView({ behavior: "instant", block: "center" });
      await Promise.allSettled(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      );
    });
  };
  const press = (target) =>
    test.info().project.use.hasTouch ? target.tap() : target.click();
  await step(1);
  const next = page.locator("#brief .next"),
    back = page.locator("#brief .back"),
    need = page.locator("[name=Need]").first();
  await expect(next).toBeHidden();
  await press(need);
  await expect(page.locator("#brief .count")).toHaveText("2 of 4");
  await step(2);
  await press(back);
  await step(1);
  await press(need);
  await step(2);
  await expect(next).toHaveText("Skip");
  await press(page.locator("[name=When]").first());
  await step(3);
  await page.fill("[name=Product]", "Job description");
  await next.click();
  await expect(page.locator("#brief .count")).toHaveText("4 of 4");
  await page.fill("[name=Name]", "Visitor");
  await next.click();
  await expect(page.locator("#brief .mail")).toHaveAttribute(
    "href",
    /This%20week/,
  );
});
