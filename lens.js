(() => {
  const hero = document.querySelector(".hero"),
    content = hero.querySelector(".in"),
    scope = document.createElement("div"),
    plane = document.createElement("div"),
    copy = content.cloneNode(true);
  scope.className = "scope";
  scope.inert = true;
  scope.setAttribute("aria-hidden", "true");
  plane.className = "plane";
  scope.append(plane);
  plane.append(copy);
  hero.append(scope);
  copy.removeAttribute("style");
  copy
    .querySelectorAll(".identity,.open,h1 span,.since,a")
    .forEach((el) => el.classList.add("bound"));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let idle,
    r,
    w,
    h,
    top,
    frame,
    manual = false;
  function measure() {
    r = scope.offsetWidth / 2;
    w = content.offsetWidth;
    h = content.offsetHeight;
    top = content.offsetTop;
    Object.assign(plane.style, { width: w + "px", height: h + "px" });
  }
  new ResizeObserver(measure).observe(content);
  measure();
  const hide = () => {
    cancelAnimationFrame(frame);
    scope.classList.remove("on");
  };
  const blocked = () =>
    calm.matches ||
    document.documentElement.classList.contains("paused") ||
    scrollY > 3;
  function show(x, y) {
    if (
      blocked() ||
      Math.abs(x - hero.clientWidth / 2) >
        Math.min(w / 2, hero.clientWidth * 0.32 + 28) ||
      y < top - 30 ||
      y > top + h + 30
    )
      return hide();
    scope.style.transform = "translate(" + (x - r) + "px," + (y - r) + "px)";
    plane.style.transform =
      "translate(" +
      (r - (x - content.offsetLeft) * 1.13) +
      "px," +
      (r - (y - top) * 1.13) +
      "px) scale(1.13)";
    scope.classList.add("on");
  }
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    manual = true;
    if (e.target.closest(".row,.tenure")) return hide();
    clearTimeout(idle);
    idle = setTimeout(hide, 1600);
    cancelAnimationFrame(frame);
    show(e.clientX, e.clientY);
  });
  hero.addEventListener("pointerleave", hide);
  window.addEventListener("resize", () => {
    hide();
    measure();
  });
  window.addEventListener("scroll", hide, { passive: true });
  calm.addEventListener("change", hide);
  new MutationObserver(() => {
    if (blocked()) hide();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  setTimeout(() => {
    if (manual || blocked()) return;
    measure();
    const phone = matchMedia(
      "(max-width:680px) and (orientation:portrait)",
    ).matches;
    const start = performance.now(),
      box = content
        .querySelector(phone ? ".logo" : "h1")
        .getBoundingClientRect();
    function sweep(now) {
      const p = Math.min(1, (now - start) / (phone ? 1100 : 2700)),
        t = (1 - Math.cos(Math.PI * p)) / 2;
      if (p >= 1 || blocked()) return hide();
      if (phone)
        show(
          box.left + box.width * (0.18 + 0.64 * t),
          box.top + box.height * 0.5,
        );
      else
        show(
          hero.clientWidth / 2 +
            (t - 0.5) * Math.min(box.width * 0.88, hero.clientWidth * 0.59),
          box.top + box.height * (0.24 + t * 0.52),
        );
      frame = requestAnimationFrame(sweep);
    }
    frame = requestAnimationFrame(sweep);
  }, 1300);
})();
document.querySelectorAll(".hero > .in .lensbutton").forEach((button) => {
  button.addEventListener("pointermove", (event) => {
    const box = button.getBoundingClientRect();
    button.style.setProperty("--x", event.clientX - box.left + "px");
    button.style.setProperty("--y", event.clientY - box.top + "px");
  });
});
(() => {
  const bio = document.querySelector("#about .read"),
    yellow = bio.querySelector(".yellow");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  for (const p of bio.children)
    for (const node of [...p.childNodes]) {
      if (node.nodeType !== 3) continue;
      node.replaceWith(
        ...node.textContent
          .split(/(\s+)/)
          .map((t) =>
            t.trim()
              ? Object.assign(document.createElement("span"), {
                  textContent: t,
                })
              : t,
          ),
      );
    }
  const words = [...bio.querySelectorAll("span,mark")];
  let pending = false;
  function paint() {
    pending = false;
    const box = bio.getBoundingClientRect(),
      vh = innerHeight;
    const still =
      calm.matches || document.documentElement.classList.contains("paused");
    if (!still && (box.top > vh || box.bottom < 0)) return;
    const rects = words.map((w) => w.getBoundingClientRect());
    words.forEach((w, i) => {
      const r = rects[i],
        v = still
          ? 1
          : Math.max(
              0,
              Math.min(
                1,
                (vh * 0.98 - r.top - ((r.left - box.left) / box.width) * 32) /
                  Math.min(100, vh * 0.16),
              ),
            );
      w.style.opacity = v === 1 ? "" : 0.13 + 0.87 * v;
      w.style.filter = v === 1 ? "" : "blur(" + (1 - v) * 5 + "px)";
      if (w === yellow) w.style.setProperty("--paint", v);
    });
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  calm.addEventListener("change", schedule);
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  document.fonts.ready.then(schedule);
  schedule();
})();
(() => {
  const link = document.querySelector(".close .big");
  link.onpointermove = (e) => {
    if (
      e.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const rect = link.getBoundingClientRect();
    link.style.setProperty("--shine", e.clientX - rect.left + "px");
  };
  link.onpointerleave = () => link.style.removeProperty("--shine");
})();
