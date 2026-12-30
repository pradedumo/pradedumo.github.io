(() => {
  const box = document.querySelector("#testimonials"),
    toggle = box.querySelector(".cycle"),
    preview = box.querySelector(".previewStack");
  const dots = [...box.querySelectorAll("[aria-pressed]")],
    quotes = box.querySelectorAll("figure"),
    images = preview.querySelectorAll("img");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let picture = 0;
  function showPicture() {
    const current = 2 * index + picture;
    images.forEach((img, i) => (img.hidden = i !== current));
    preview.setAttribute(
      "aria-label",
      images[current].alt + ". Show next picture, " + (2 - picture) + " of 2",
    );
  }
  let index = 0,
    elapsed = 0,
    last = 0,
    active = false,
    paused = calm.matches,
    over = false,
    frame;
  function render() {
    box.style.setProperty("--played", paused ? 1 : elapsed / 14000);
    dots.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(index === i));
      quotes[i].hidden = index !== i;
    });
    showPicture();
    toggle.textContent = paused ? "▶" : "Ⅱ";
    toggle.setAttribute(
      "aria-label",
      (paused ? "Play" : "Pause") + " recommendations",
    );
    box.classList.toggle("voices-paused", paused);
  }
  function choose(i) {
    picture = 0;
    index = i;
    elapsed = 0;
    render();
  }
  function tick(now) {
    if (last) elapsed += now - last;
    last = now;
    if (elapsed >= 14000) choose(1 - index);
    box.style.setProperty("--played", elapsed / 14000);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (active && !paused && !over && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  function pause() {
    paused = true;
    render();
    sync();
  }
  dots.forEach(
    (b, i) =>
      (b.onclick = () => {
        choose(i);
        pause();
      }),
  );
  preview.onclick = () => {
    picture = 1 - picture;
    showPicture();
    elapsed = 0;
    last = 0;
  };
  toggle.onclick = () => {
    paused = !paused;
    box.classList.toggle("fieldPaused", paused);
    render();
    sync();
  };
  preview.onmouseenter = () => {
    over = true;
    sync();
  };
  preview.onmouseleave = () => {
    over = false;
    sync();
  };
  box.addEventListener("focusin", (e) => {
    if (e.target !== toggle && e.target.matches(":focus-visible")) pause();
  });
  document.addEventListener("visibilitychange", sync);
  calm.addEventListener("change", pause);
  new IntersectionObserver(
    ([e]) => {
      active = e.isIntersecting;
      sync();
    },
    { threshold: 0.2 },
  ).observe(box);
  render();
})();

// Stationary halftone grid with travelling waves of ink.
(() => {
  const box = document.querySelector("#testimonials"),
    canvas = document.createElement("canvas");
  canvas.className = "dotField";
  canvas.setAttribute("aria-hidden", "true");
  box.prepend(canvas);
  const ctx = canvas.getContext("2d"),
    calm = matchMedia("(prefers-reduced-motion: reduce)");
  let width,
    height,
    visible = false,
    clock = 0,
    last = 0,
    frame;
  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const step = 10,
      t = clock * 0.78,
      span = Math.min(width, 1100),
      k = 6.28 / span;
    ctx.fillStyle = "rgba(52,52,70,.105)";
    ctx.beginPath();
    for (let y = 5; y < height; y += step) {
      const bend = 1.45 * Math.sin(y * 0.009 - t * 0.53),
        slope = y * 0.012 + t * 0.81;
      for (let x = 5; x < width; x += step) {
        const v =
          0.5 +
          0.32 * Math.sin(x * k + bend + t * 1.45) +
          0.18 * Math.cos(x * k * 1.7 - slope);
        const r = 0.52 + 3.36 * v * v;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
  function tick(now) {
    if (now - last >= 40) {
      if (last) clock += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (
      visible &&
      !document.hidden &&
      !calm.matches &&
      !box.classList.contains("fieldPaused") &&
      !document.documentElement.classList.contains("paused")
    )
      frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    width = box.clientWidth;
    height = box.clientHeight;
    const scale = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(box);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(box);
  const observer = new MutationObserver(sync);
  for (const node of [box, document.documentElement])
    observer.observe(node, { attributes: true, attributeFilter: ["class"] });
  calm.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
})();
