(() => {
  const root = document.querySelector("#process"),
    list = root.querySelector(".steps"),
    cards = [...list.children],
    tabs = [...root.querySelectorAll(".paths button")],
    nums = [...root.querySelectorAll(".rule button")];
  let mode = 0,
    frame,
    old,
    arm;
  function stop() {
    cancelAnimationFrame(frame);
    old?.remove();
    arm?.remove();
  }
  function update() {
    cards.forEach((card, i) => {
      [...card.children].forEach(
        (part, k) => (part.hidden = Math.floor(k / 2) !== mode),
      );
      const label = mode ? card.dataset.ad : card.dataset.qa;
      nums[i].dataset.label = label;
      nums[i].setAttribute("aria-label", "Step " + (i + 1) + ", " + label);
    });
    tabs.forEach((t, i) => t.setAttribute("aria-pressed", String(mode === i)));
  }
  nums.forEach((n) => {
    n.addEventListener("click", stop);
    n.addEventListener("keydown", stop);
  });
  tabs.forEach(
    (t, i) =>
      (t.onclick = () => {
        if (i === mode) return;
        stop();
        const card = cards.find((c) => !c.hidden);
        old = card.cloneNode(true);
        old.inert = true;
        old.setAttribute("aria-hidden", "true");
        old.className = "previous";
        old
          .querySelectorAll("canvas")
          .forEach((node, k) =>
            node
              .getContext("2d")
              .drawImage(card.querySelectorAll("canvas")[k], 0, 0),
          );
        mode = i;
        update();
        if (
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          document.documentElement.classList.contains("paused")
        )
          return;
        arm = document.createElement("i");
        arm.className = "swing";
        arm.setAttribute("aria-hidden", "true");
        list.append(old, arm);
        const w = list.clientWidth,
          h = list.clientHeight,
          start = performance.now(),
          limit = Math.atan((w / 2 + 16) / h);
        function tick(now) {
          const p = Math.min(1, (now - start) / 760);
          if (p >= 1) return stop();
          const angle = (i ? -1 : 1) * limit * Math.cos(p * Math.PI),
            x = w / 2 + Math.tan(angle) * h;
          const side = i ? w : 0;
          old.style.clipPath =
            "polygon(" +
            side +
            "px 0," +
            x +
            "px 0," +
            (2 * x - w / 2) +
            "px 100%," +
            side +
            "px 100%)";
          arm.style.transform = "rotate(" + -angle + "rad)";
          frame = requestAnimationFrame(tick);
        }
        tick(start);
      }),
  );
  update();
})();
// Native scroll drives the same selection as the numbered shortcuts.
(() => {
  const section = document.querySelector("#process"),
    panel = section.querySelector(".hold");
  const buttons = [...section.querySelectorAll(".rule button")];
  section.classList.add("scrolling");
  let driving = false,
    scheduled = false;
  const rail = section.querySelector(".rule"),
    calm = matchMedia("(prefers-reduced-motion: reduce)");
  rail.insertAdjacentHTML(
    "afterbegin",
    '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="step-join" x="-10%" y="-50%" width="120%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 23 -10"/></filter></defs></svg><canvas class="meter" aria-hidden="true"></canvas><div aria-hidden="true" class="fluid"><i class="slug"></i></div>',
  );
  rail.insertAdjacentHTML(
    "beforeend",
    '<div class="runner" aria-hidden="true"><b></b><span></span></div>',
  );
  const meter = rail.querySelector(".meter"),
    ctx = meter.getContext("2d"),
    runner = rail.querySelector(".runner"),
    slug = rail.querySelector(".slug");
  const dots = buttons.map(() =>
    slug.parentNode.appendChild(document.createElement("i")),
  );
  const bridge = slug.parentNode.appendChild(document.createElement("i"));
  let pos,
    goal = 0,
    raf,
    last,
    active = 0;
  function render() {
    const w = rail.clientWidth,
      m = runner.offsetWidth,
      inc = (w - 50) / 4;
    const x = 6 + (w - m - 12) * pos,
      mid = x + m / 2;
    const label = buttons[active].dataset.label,
      key = active + label;
    if (key !== last) {
      last = key;
      runner.querySelector("b").textContent = active + 1;
      runner.querySelector("span").textContent = label;
      runner.classList.toggle("reverse", active > 2);
      if (!calm.matches)
        runner.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 190 });
    }
    runner.style.setProperty("--caption", w / 2 - x + "px");
    runner.style.transform = slug.style.transform = "translateX(" + x + "px)";
    const scale = Math.min(devicePixelRatio, 2);
    if (meter.width !== Math.round(w * scale)) {
      meter.width = Math.round(w * scale);
      meter.height = 50 * scale;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, 50);
    bridge.hidden = true;
    buttons.forEach((button, j) => {
      const center = 25 + inc * j,
        done = center <= mid;
      button.classList.toggle("done", done);
      dots[j].style.left = center - 12 + "px";
      dots[j].hidden = !done;
      const gap = x - center;
      if (gap > 0 && gap < 55) {
        bridge.hidden = false;
        const thickness = 16 - (7 * gap) / 55;
        Object.assign(bridge.style, {
          left: center + "px",
          width: gap + 10 + "px",
          height: thickness + "px",
          top: 25 - thickness / 2 + "px",
        });
      }
      button.style.opacity = Math.abs(center - mid) < m / 2 + 2 ? "0" : "1";
      if (j === 4) return;
      const count = Math.max(2, Math.round(inc / 12));
      for (let k = 2; k < count - 1; k++) {
        const a = center + (k * inc) / count;
        const height =
          14 + 22 * Math.exp(-Math.pow((Math.abs(a - mid) - m / 2) / 34, 2));
        ctx.fillStyle = a < mid ? "#505165" : "#dfe1eb";
        ctx.fillRect(Math.round(a), 25 - height / 2, 1, height);
      }
    });
  }
  function follow() {
    raf = 0;
    pos += 0.24 * (goal - pos);
    if (Math.abs(pos - goal) < 0.0005) pos = goal;
    render();
    if (pos !== goal) raf = requestAnimationFrame(follow);
  }
  function track(progress, index) {
    active = index;
    goal = Math.max(0, Math.min(1, (progress - 0.1) / 0.8));
    if (calm.matches) goal = pos = index / 4;
    if (pos === undefined) pos = goal;
    if (!raf) follow();
  }
  section.querySelector(".paths").addEventListener("click", schedule);
  // Each scene uses a local scroll timeline. SVG translate/rotate properties
  // leave each card's original perspective matrix intact.
  const scenes = [...section.querySelectorAll(".steps > li")].map(
    (card, index) => {
      const [qa, ad] = card.querySelectorAll(".viz");
      const selectors = [
        ".line > g",
        ".line > g, .line > path:not(.dash), .line > text",
        ".board i",
        ".desk .shot,.tracks p",
        ".frame,.final li",
      ];
      return [qa, ad].map((viz, side) => {
        const nodes = [
          ...viz.querySelectorAll(side ? selectors[index] : "[data-build]"),
        ];
        const layers = nodes.map((node, j) => {
          node.classList.add("piece");
          const [x, y, angle] = node.dataset.build
            ? node.dataset.build.split(",").map(Number)
            : index === 2
              ? [
                  ((j % 3) - 1) * 62,
                  (Math.floor(j / 3) - 1) * 62,
                  j % 2 ? 14 : -14,
                ]
              : index > 2
                ? [j ? 55 : -35, j ? 12 : -22, j ? 0 : -6]
                : [j % 2 ? 65 : -65, j % 2 ? -26 : 38, j % 2 ? 7 : -7];
          const strokes = [...node.querySelectorAll(".good,.alert,.draw")];
          strokes.forEach((path) => {
            path.setAttribute("pathLength", "1");
            path.style.strokeDasharray = "1";
          });
          return {
            node,
            x,
            y,
            angle,
            strokes,
            detail: node.querySelector(".detail"),
          };
        });
        return { viz, layers };
      });
    },
  );
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (v) => {
    const t = clamp(v);
    return t * t * (3 - 2 * t);
  };
  function assemble(index, progress) {
    const local = progress * 5 - index;
    const still =
      calm.matches || document.documentElement.classList.contains("paused");
    const build = still
      ? 1
      : clamp(
          Math.min(
            (local + 0.015) / 0.48,
            index === 4 ? 1 : (1 - local) / 0.27,
          ),
        );
    for (const { viz, layers } of scenes[index]) {
      if (viz.hidden) continue;
      viz.style.setProperty("--t", smooth((build - 0.66) / 0.34));
      viz.style.setProperty("--paper", 0.28 + build * 0.72);
      layers.forEach(({ node, x, y, angle, strokes, detail }, j) => {
        if (detail) {
          // Preserve the four columns. Reveal one source at a time, then the buyer.
          const phase = j === 0 ? 1 : smooth((build - (j - 1) * 0.3) / 0.4);
          node.style.translate = "0 " + (1 - phase) * 15 + "px";
          node.style.opacity = 0.55 + 0.45 * phase;
          detail.style.opacity = phase;
          detail.style.translate = "0 " + (1 - phase) * 6 + "px";
          node.style.setProperty("--t", smooth((build - j * 0.25) / 0.25));
          return;
        }
        const stagger = j / Math.max(1, layers.length - 1);
        const t = smooth((build - stagger * 0.56) / 0.44);
        const amount = j === 0 ? 0.64 + 0.36 * t : t;
        node.style.opacity = amount;
        node.style.translate =
          x * (1 - amount) + "px " + y * (1 - amount) + "px";
        node.style.rotate = angle * (1 - amount) + "deg";
        node.style.scale = 0.85 + 0.15 * amount;
        strokes.forEach(
          (path) =>
            (path.style.strokeDashoffset = 1 - smooth((t - 0.25) / 0.75)),
        );
      });
    }
  }
  calm.addEventListener("change", schedule);
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  function geometry() {
    const start =
      section.getBoundingClientRect().top -
      parseFloat(getComputedStyle(panel).top);
    return { start, travel: section.offsetHeight - panel.offsetHeight };
  }
  function paint() {
    scheduled = false;
    const { start, travel } = geometry();
    const pinned = start < 90 && start > -travel - 90;
    section.classList.toggle("pinned", pinned);
    if (start > innerHeight || start < -travel - innerHeight) return;
    const index = Math.max(0, Math.min(4, Math.floor((-start / travel) * 5)));
    track(-start / travel, index);
    assemble(index, -start / travel);
    if (buttons[index].getAttribute("aria-pressed") !== "true") {
      driving = true;
      buttons[index].click();
      driving = false;
    }
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(paint);
    }
  }
  function jump(index) {
    if (driving) return;
    const { start, travel } = geometry();
    scrollTo({
      top: scrollY + start + (travel * (index + 0.5)) / 5,
      behavior: "instant",
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => jump(i));
    button.addEventListener("keydown", (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key))
        jump(buttons.indexOf(document.activeElement));
    });
  });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.fonts.ready.then(schedule);
  schedule();
})();
