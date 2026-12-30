(() => {
  const $ = (s, e = document) => e.querySelector(s),
    $$ = (s, e = document) => [...e.querySelectorAll(s)],
    root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    step = (a, b, v) => {
      v = clamp((v - a) / (b - a));
      return v * v * (3 - 2 * v);
    };
  const seen = new Map(),
    near = new IntersectionObserver(
      (es) => es.forEach((e) => seen.set(e.target, e.isIntersecting)),
      { rootMargin: "80px" },
    ),
    watch = (e) => {
      near.observe(e);
      return () => seen.get(e);
    };

  /* ---------- headings settle in once ---------- */
  const rise = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          rise.unobserve(e.target);
        }
      }),
    { rootMargin: "0px 0px -8% 0px" },
  );
  $$(".work h2,.two,.fan").forEach((h) => {
    h.classList.add("rise");
    rise.observe(h);
  });
  const cased = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          cased.unobserve(e.target);
        }
      }),
    { threshold: 0.3 },
  );
  $$(".case").forEach((c) => cased.observe(c));

  /* ---------- five steps ---------- */
  const items = $$(".steps>li"),
    btns = $$(".rule button"),
    rule = $(".rule");
  function selectStep(i) {
    rule.style.setProperty("--at", i / (btns.length - 1));
    items.forEach((li, k) => {
      li.hidden = k !== i;
      li.style.setProperty("--on", k === i ? 1 : 0);
      li.style.setProperty("--t", k === i ? 1 : 0);
      btns[k].setAttribute("aria-pressed", String(k === i));
    });
    $$(".final li").forEach((li) => li.classList.toggle("ok", i === 4));
  }
  btns.forEach((btn, i) => {
    btn.style.setProperty("--i", i);
    btn.addEventListener("click", () => selectStep(i));
    btn.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      e.preventDefault();
      const next =
        (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
      btns[next].focus();
      selectStep(next);
    });
  });
  $(".steps").setAttribute("aria-live", "polite");
  selectStep(0);
  for (const group of $$(".more"))
    group.addEventListener("toggle", () => {
      if (!group.open) for (const video of $$("video", group)) video.pause();
    });
  /* ---------- floating menu ---------- */
  const dock = $(".dock"),
    links = $$(".dk-links a"),
    stops = links.map((a) => $(a.getAttribute("href")));
  const faq = $("#faq"),
    compactNav = $(".compactNav");
  function collapseNav() {
    compactNav.setAttribute("aria-expanded", "false");
  }
  compactNav.onclick = () =>
    compactNav.setAttribute(
      "aria-expanded",
      String(compactNav.getAttribute("aria-expanded") !== "true"),
    );
  document.addEventListener("click", (e) => {
    if (!compactNav.contains(e.target)) collapseNav();
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      compactNav.getAttribute("aria-expanded") === "true"
    ) {
      collapseNav();
      compactNav.focus();
    }
  });
  dock.addEventListener("focusout", (e) => {
    if (!dock.contains(e.relatedTarget)) collapseNav();
  });
  const menu = () => {
    dock.style.setProperty("--logo-angle", scrollY * 0.25 + "deg");
    const show =
      scrollY > innerHeight * 0.72 &&
      faq.getBoundingClientRect().top > innerHeight * 0.85;
    if (!show) collapseNav();
    dock.classList.toggle("on", show);
    let on = -1;
    let nearest = -Infinity;
    stops.forEach((s, i) => {
      if (!s.getClientRects().length) return;
      const top = s.getBoundingClientRect().top;
      if (top <= innerHeight * 0.5 && top > nearest) {
        nearest = top;
        on = i;
      }
    });
    links.forEach((a, i) =>
      i === on
        ? a.setAttribute("aria-current", "true")
        : a.removeAttribute("aria-current"),
    );
  };
  const compact = matchMedia("(max-height: 650px)");
  const layout = () => {
    root.classList.toggle("stack", calm || compact.matches);
  };
  compact.addEventListener("change", layout);
  layout();
  let due = false;
  const tick = () => {
    due = false;
    menu();
  };
  addEventListener(
    "scroll",
    () => {
      if (!due) {
        due = true;
        requestAnimationFrame(tick);
      }
    },
    { passive: true },
  );
  addEventListener("resize", tick);
  document.fonts.ready.then(tick);
  tick();
  document.addEventListener("toggle", tick, true);
  if ("ResizeObserver" in window) new ResizeObserver(tick).observe($(".sheet"));

  // Only one ad should play at a time.
  // Keep the active input and step controls reachable as mobile keyboards resize.
  function revealInput() {
    const el = document.activeElement;
    if (
      !el?.matches(
        "#brief input:not([type=radio]),#brief textarea:not([readonly])",
      )
    )
      return;
    const box = el.getBoundingClientRect(),
      view = window.visualViewport;
    const start = view?.offsetTop || 0,
      end = start + (view?.height || innerHeight);
    const bottom = document
      .querySelector("#brief .foot")
      .getBoundingClientRect().bottom;
    const offset = Math.min(
      box.top - start - 12,
      Math.max(box.bottom - end + 16, bottom - end + 12),
    );
    if (box.top < start || bottom > end)
      window.scrollBy({ top: offset, behavior: "instant" });
  }
  window.visualViewport?.addEventListener("resize", () =>
    requestAnimationFrame(revealInput),
  );
  document.addEventListener("focusin", () =>
    requestAnimationFrame(revealInput),
  );
  const spots = $$("#screening video");

  /* ---------- checklists: one for an ad, one that really runs on this page ---------- */
  (() => {
    const box = $("#runs"),
      pick = $("#pick"),
      note = $("#runs-note"),
      on = watch(box);
    let job = 0;
    const lum = (c) => {
      const v = c
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map((x) => {
          x /= 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
      return v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722;
    };
    const sets = {
      ad: [
        ["The product matches the real one"],
        ["Hands, labels and numbers are right"],
        ["Claims match the product brief"],
        ["Captions read well on a phone"],
        ["Speech is clear over the music"],
      ],
      page: [
        [
          "Internal links have targets",
          () =>
            $$("a[href]").every((a) => {
              const h = a.getAttribute("href");
              return h && h !== "#" && (h[0] !== "#" || $(h));
            }),
        ],
        [
          "Images have an alt attribute",
          () => $$("img").every((i) => i.hasAttribute("alt")),
        ],
        ["Nothing runs off the side", () => root.scrollWidth <= innerWidth],
        [
          "Sampled text meets 4.5:1 contrast",
          () =>
            $$(".read p,.txt p,.faq summary,.lead p").every(
              (e) => 1.05 / (lum(getComputedStyle(e).color) + 0.05) >= 4.5,
            ),
        ],
        [
          "Main controls are at least 34px tall",
          () =>
            $$(".go,.dk-links a,summary,.opts label").every((e) => {
              const r = e.getBoundingClientRect();
              return !r.height || r.height >= 34;
            }),
        ],
      ],
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const run = async () => {
      const me = ++job,
        k = pick.value,
        set = sets[k];
      box.innerHTML = set
        .map(([t]) => `<li><span>${t}</span><i></i></li>`)
        .join("");
      const li = [...box.children];
      note.textContent =
        k === "ad"
          ? "I check every ad against the brief."
          : "Running on this page now.";
      if (calm && k === "ad") {
        li.forEach((l) => (l.dataset.s = "ok"));
        return;
      }
      while (!on()) {
        await wait(250);
        if (me !== job) return;
      }
      let good = 0;
      for (let i = 0; i < set.length; i++) {
        li[i].dataset.s = "run";
        await wait(calm ? 0 : 450);
        if (me !== job) return;
        const ok = set[i][1] ? !!set[i][1]() : true;
        li[i].dataset.s = ok ? "ok" : "no";
        good += ok;
        await wait(calm ? 0 : 80);
        if (me !== job) return;
      }
      if (k === "page")
        note.textContent =
          good === set.length
            ? `${good} of ${set.length} passed just now.`
            : `${good} of ${set.length} passed. See the flagged checks.`;
    };
    pick.addEventListener("change", run);
    run();
  })();

  /* ---------- globe ---------- */
  (() => {
    const c = $("#globe"),
      x = c.getContext("2d"),
      on = watch(c);
    const L =
      "-168,66 -160,71 -141,70 -128,70 -115,68 -108,68 -95,72 -90,69 -82,69 -82,64 -94,60 -92,57 -82,55 -80,51 -79,55 -77,62 -70,61 -65,59 -61,55 -56,52 -60,50 -66,50 -64,46 -60,46 -66,44 -70,43 -70,41 -74,40 -76,37 -76,35 -81,31 -80,26 -82,28 -84,30 -90,29 -94,29 -97,27 -97,22 -94,18 -91,19 -90,21 -87,21 -88,16 -83,15 -83,10 -79,9 -80,7 -85,10 -88,13 -94,16 -102,18 -106,22 -110,27 -114,31 -112,27 -110,23 -113,27 -117,33 -121,35 -124,40 -124,47 -128,51 -134,58 -141,60 -150,60 -158,56 -165,54 -158,59 -165,62|-80,73 -70,70 -62,66 -66,62 -73,65 -78,70|-117,73 -105,73 -102,69 -115,69|-90,82 -62,82 -78,76 -90,77|-73,78 -60,82 -30,83 -18,79 -22,70 -40,65 -44,60 -52,65 -54,70 -60,76|-84,22 -80,23 -75,20 -78,20|-74,20 -69,19 -70,18 -74,18|-79,8 -75,11 -72,12 -62,10 -57,6 -51,4 -49,0 -44,-2 -38,-4 -35,-7 -38,-13 -39,-18 -42,-23 -48,-26 -49,-29 -53,-33 -57,-35 -58,-38 -62,-39 -65,-42 -66,-46 -69,-51 -68,-54 -72,-53 -75,-49 -74,-43 -73,-37 -71,-30 -70,-20 -76,-14 -80,-6 -81,-4 -80,0 -77,4|-6,35 10,37 11,33 20,31 30,31 34,30 37,22 39,16 43,11 51,12 48,5 42,-1 39,-6 40,-14 35,-20 35,-24 32,-28 27,-33 18,-34 15,-27 12,-18 13,-9 9,-1 9,4 4,6 -4,5 -8,4 -13,8 -17,14 -16,20 -13,27 -9,31|49,-12 50,-16 47,-25 44,-24 44,-17|-9,37 -9,43 -2,43 -1,46 -4,48 2,51 5,53 8,54 8,57 10,57 11,54 14,54 19,54 21,57 24,59 30,60 23,60 21,62 25,65 22,66 17,61 18,60 16,56 13,55 11,59 7,58 5,61 12,66 20,70 28,71 40,67 33,66 38,64 44,66 46,68 54,68 60,69 68,68 70,73 80,73 100,77 113,74 130,71 140,72 160,70 170,69 180,68 180,65 177,62 165,60 163,56 157,51 156,58 160,61 150,59 142,59 136,54 141,52 140,47 133,43 129,41 129,36 126,34 126,38 121,39 122,37 119,35 122,31 120,26 114,22 108,21 106,19 109,13 107,10 105,9 104,10 101,13 100,9 103,5 103,1 101,3 98,8 98,14 97,17 94,16 92,21 89,22 86,20 80,15 80,10 77,8 74,14 73,20 70,21 67,24 61,25 57,27 52,28 48,30 50,26 52,24 56,26 59,22 55,17 45,13 43,16 39,21 35,28 34,31 36,36 30,36 27,37 26,40 31,41 36,41 41,41 37,45 39,47 35,46 31,46 28,43 28,41 24,40 23,37 21,37 19,41 13,45 13,43 18,40 16,38 12,42 9,44 3,43 3,41 0,39 -2,36 -5,36|-5,50 1,51 1,53 -1,55 -2,57 -5,58 -6,56 -3,54 -4,52|-10,52 -6,52 -6,55 -9,54|-24,65 -14,65 -18,63 -22,64|130,31 131,34 136,36 139,38 140,41 141,45 145,43 141,41 142,39 140,35 136,34 132,32|120,23 121,25 122,24 121,22|119,16 120,19 122.500,19 122,16 124,14 124,12 121,13|121,12 126,13 126,10 122,9|121,7 124,9 127,9 127,6 125,5 124,6|109,1 111,2 115,5 117,7 119,5 117,1 116,-3 112,-3 110,-1|95,5 98,4 104,-1 106,-5 104,-5 100,-1|105,-6 108,-6 114,-7 114,-9 108,-8|119,-5 119,-2 120,1 125,2 121,0 121,-2 123,-4 121,-4|131,-1 135,-3 138,-1 145,-4 150,-10 147,-9 143,-9 138,-8 133,-4|114,-22 122,-18 126,-14 130,-12 136,-12 136,-15 140,-17 142,-11 146,-19 153,-25 153,-31 150,-37 144,-38 138,-35 131,-31 124,-33 118,-35 115,-34 115,-29|145,-41 148,-41 147,-44|173,-35 178,-38 175,-41 173,-39|172,-41 174,-42 169,-46 167,-45|80,9 82,7 80,6"
        .split("|")
        .map((p) => p.split(" ").map((q) => q.split(",").map(Number)));
    const hit = (P, a, b) => {
        let r = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [xi, yi] = P[i],
            [xj, yj] = P[j];
          if (yi > b !== yj > b && a < ((xj - xi) * (b - yi)) / (yj - yi) + xi)
            r = !r;
        }
        return r;
      },
      caspian = [
        [48, 46],
        [53, 46],
        [53, 40],
        [54, 37],
        [49, 37],
        [49, 42],
      ];
    const D = Math.PI / 180,
      V = (lo, la) => [
        Math.cos(la * D) * Math.sin(lo * D),
        Math.sin(la * D),
        Math.cos(la * D) * Math.cos(lo * D),
      ],
      pts = [];
    for (let la = -56; la <= 82; la += 2)
      for (let lo = -180, s = 2 / Math.cos(la * D); lo < 180; lo += s)
        if (L.some((p) => hit(p, lo, la)) && !hit(caspian, lo, la))
          pts.push(V(lo, la));
    const home = [121.2, 14.2],
      towns = [
        ["Sydney", 151.2, -33.9, "Australia/Sydney"],
        ["London", -0.1, 51.5, "Europe/London"],
        ["New York", -74, 40.7, "America/New_York"],
        ["Los Angeles", -118.2, 34, "America/Los_Angeles"],
      ].map(([n, lo, la, z]) => {
        const a = V(...home),
          b = V(lo, la),
          w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]),
          arc = [];
        for (let i = 0; i <= 48; i++) {
          const t = i / 48,
            k = Math.sin((1 - t) * w) / Math.sin(w),
            m = Math.sin(t * w) / Math.sin(w),
            h = 1 + Math.sin(t * Math.PI) * 0.045 * w;
          arc.push([0, 1, 2].map((j) => (a[j] * k + b[j] * m) * h));
        }
        return { n, z, v: b, arc };
      });
    const clock = (z) =>
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: z,
      })
        .format(new Date())
        .toLowerCase();
    let lon = 72,
      hold = false,
      push = 0,
      px = 0,
      w = 0,
      d = 1,
      last = 0;
    c.addEventListener("pointerdown", (e) => {
      hold = true;
      px = e.clientX;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener("pointermove", (e) => {
      if (hold) {
        push = -(e.clientX - px) * 0.32;
        lon += push;
        px = e.clientX;
        calm && draw();
      }
    });
    ["pointerup", "pointercancel"].forEach((k) =>
      c.addEventListener(k, () => (hold = false)),
    );
    const draw = () => {
      if (w !== c.clientWidth) {
        w = c.clientWidth;
        d = Math.min(devicePixelRatio || 1, 2);
        c.width = c.height = w * d;
      }
      const R = w * 0.415,
        C = w * 0.5,
        la = 17 * D,
        cl = Math.cos(lon * D),
        sl = Math.sin(lon * D),
        ca = Math.cos(la),
        sa = Math.sin(la);
      const P = (v) => {
        const a = v[0] * cl - v[2] * sl,
          z = v[0] * sl + v[2] * cl;
        return [C + a * R, C - (v[1] * ca - z * sa) * R, v[1] * sa + z * ca];
      };
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, w, w);
      const g = x.createRadialGradient(C, C, R * 0.72, C, C, R);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.86, "#FAFAFD");
      g.addColorStop(1, "#E2E3EC");
      x.fillStyle = g;
      x.beginPath();
      x.arc(C, C, R, 0, 7);
      x.fill();
      x.fillStyle = "#4A495C";
      for (const v of pts) {
        const p = P(v);
        if (p[2] > 0.03) {
          x.globalAlpha = Math.min(0.8, 0.12 + p[2] * 0.8);
          const r = 0.55 + p[2] * 0.75;
          x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
        }
      }
      x.globalAlpha = 1;
      x.lineWidth = 1.7;
      x.strokeStyle = "#E3281E";
      x.lineCap = "round";
      for (const t of towns) {
        x.beginPath();
        let up = false;
        for (const v of t.arc) {
          const p = P(v),
            show = p[2] > 0 || Math.hypot(p[0] - C, p[1] - C) > R;
          show ? (up ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])) : 0;
          up = show;
        }
        x.stroke();
      }
      const tag = (v, s, me) => {
        const p = P(v);
        if (p[2] < 0.12) return;
        x.globalAlpha = clamp((p[2] - 0.12) * 5);
        x.font = "500 13px 'DM Sans',sans-serif";
        const tw = x.measureText(s).width + 20;
        x.fillStyle = me ? "#E3281E" : "#17161B";
        x.beginPath();
        x.arc(p[0], p[1], me ? 5 : 3.5, 0, 7);
        x.fill();
        const lx =
          p[0] + 9 + tw > w - 16
            ? Math.max(16, p[0] - 9 - tw)
            : Math.max(16, p[0] + 9);
        x.fillStyle = me ? "#17161B" : "#fff";
        x.shadowColor = "rgb(50 48 80/.2)";
        x.shadowBlur = me ? 0 : 8;
        x.shadowOffsetY = me ? 0 : 2;
        x.beginPath();
        x.roundRect(lx, p[1] - 13, tw, 26, 13);
        x.fill();
        x.shadowColor = "transparent";
        x.fillStyle = me ? "#fff" : "#4A495C";
        x.textBaseline = "middle";
        x.fillText(s, lx + 10, p[1] + 1);
      };
      for (const t of towns) tag(t.v, t.n + " " + clock(t.z));
      tag(V(...home), "Me " + clock("Asia/Manila"), true);
      x.globalAlpha = 1;
    };
    if (calm) {
      document.fonts.ready.then(draw);
      draw();
    } else {
      const f = (t) => {
        requestAnimationFrame(f);
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (!on()) return;
        if (!hold && !root.classList.contains("paused")) {
          push *= 0.94;
          lon += push + dt * 5;
        }
        draw();
      };
      requestAnimationFrame(f);
    }
    addEventListener("resize", () => {
      w = 0;
      calm && draw();
    });
  })();

  // Preview analytics. Count actions per audience in this tab only. No form text, IDs or network requests.
  const audience = root.dataset.focus;
  const bucket = "portfolio-v9.1:" + audience;
  function countEvent(name) {
    window.dispatchEvent(
      new CustomEvent("portfolio-action", {
        detail: { audience, action: name },
      }),
    );
    try {
      const counts = JSON.parse(sessionStorage.getItem(bucket) || "{}");
      counts[name] = (counts[name] || 0) + 1;
      sessionStorage.setItem(bucket, JSON.stringify(counts));
    } catch {}
  }
  $(".copy-address").onclick = async () => {
    const email = $(".direct").href.slice(7),
      status = $(".fallback [role=status]");
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = "Email address copied.";
      countEvent("address_copied");
    } catch {
      const input = $(".fallback input");
      input.value = email;
      input.hidden = false;
      input.focus();
      input.select();
      status.textContent = "Select Copy on your device.";
    }
  };
  const sections = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.isIntersecting) {
        countEvent("view_" + e.target.id);
        sections.unobserve(e.target);
      }
  });
  for (const el of $$("#samples,#process,#experience,#contact"))
    sections.observe(el);
  countEvent("focus_version");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    if (a.closest(".hero")) countEvent("hero_" + (a.hash.slice(1) || "resume"));
    if (a.hasAttribute("download")) countEvent("source_download_requested");
    if (a.pathname.endsWith("/automation-report/"))
      countEvent("report_open_requested");
    if (a.closest("footer")) countEvent("footer_click");
    if (a.protocol === "mailto:") countEvent("email_open_requested");
    if (a.hostname === "github.com") countEvent("github_click");
    if (a.pathname.endsWith("resume.pdf")) countEvent("resume_click");
  });
  $("#qa-sample").addEventListener("click", () =>
    countEvent("qa_case_interaction"),
  );
  for (const v of spots) {
    v.addEventListener("play", () => countEvent("video_play"));
    v.addEventListener("ended", () => countEvent("video_complete"));
  }

  const form = $("#brief"),
    sets = $$("fieldset", form),
    back = $(".back", form),
    next = $(".next", form);
  const review = $(".review", form),
    notice = $(".notice", form),
    output = $("textarea", review);
  const field = (name) => form.elements.namedItem(name);
  const value = (name) => field(name).value.trim();
  const prompts = {
    "Full-time QA role": [
      "What role are you hiring for?",
      "Job title and a link to the job description or a short summary",
      "When would you like to interview?",
      "Company",
    ],
    "Test automation": [
      "What should I automate?",
      "App, test framework and the workflows you want covered",
      "When should automation start?",
      "Team or company",
    ],
    "Software testing": [
      "What needs testing?",
      "App or site link, platform and feature",
      "When is the release?",
      "Team or company",
    ],
    "Ad strategy and scripts": [
      "What should the campaign achieve?",
      "Offer, audience or product link",
      "When do you need the scripts?",
      "Brand",
    ],
    "AI video ads": [
      "What should the ad show?",
      "Product link, audience and how many versions you need",
      "When does testing start?",
      "Brand",
    ],
    "Something else": [
      "What would you like help with?",
      "Describe your goal in a few words",
      "When would you like to start?",
      "Organization",
    ],
  };
  let briefStep = 0,
    completed = false,
    editing = false,
    category = value("Need");
  function syncCategory() {
    const current = value("Need");
    if (category === current) return;
    category = current;
    field("Product").value = "";
    $$("[name=When]", form).forEach((r) => (r.checked = false));
    output.value = "";
    $(".mail", review).removeAttribute("href");
    editing = false;
  }
  function adapt() {
    const p = prompts[value("Need")];
    if (!p) return;
    $("legend", sets[2]).textContent = p[0];
    $(".field span", sets[2]).textContent = p[1];
    $("legend", sets[1]).textContent = p[2] + " (optional)";
    $$("label span", sets[3])[1].textContent = p[3] + " (optional)";
  }
  const contact = form.closest("#contact");
  const motionOK = () => !calm && !root.classList.contains("paused");
  let advanceTimer,
    leaving = false;
  function transitionTo(n) {
    if (leaving) return;
    if (!motionOK()) return show(n);
    leaving = true;
    const old = sets[briefStep] || review;
    old.classList.add("departing");
    setTimeout(() => {
      old.classList.remove("departing");
      leaving = false;
      show(n);
    }, 160);
  }
  function show(n, focus = true) {
    clearTimeout(advanceTimer);
    contact.classList.toggle("focused-brief", n > 0);
    briefStep = n;
    $(".reset-note", form).hidden = !(value("Product") || value("When"));
    notice.textContent = "";
    sets.forEach((s, i) => {
      s.classList.toggle("now", i === n);
      s.disabled = i !== n;
    });
    review.hidden = n !== 4;
    $(".foot", form).hidden = n === 4;
    back.hidden = n === 0;
    form.dataset.step = n + 1;
    $(".count", form).textContent = n < 4 ? n + 1 + " of 4" : "";
    $$(".step-bars i", form).forEach((bar, i) => {
      bar.classList.toggle("current", i === n);
      bar.classList.toggle("complete", i < n);
    });
    next.hidden = n === 0;
    next.textContent =
      n === 1 ? "Skip" : editing || n === 3 ? "Review" : "Next";
    if (focus) {
      const el = n === 4 ? $("h3", review) : $("legend", sets[n]);
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      const bounds = form.getBoundingClientRect();
      const available = window.visualViewport?.height || innerHeight;
      if (bounds.height + 32 > available) {
        el.scrollIntoView({ block: "start", behavior: "instant" });
      } else if (bounds.top < 12 || bounds.bottom > available - 12) {
        form.scrollIntoView({
          block: "center",
          behavior: motionOK() ? "smooth" : "instant",
        });
      }
    }
  }
  form.addEventListener("input", () => countEvent("brief_started"), {
    once: true,
  });
  form.addEventListener("input", (e) => {
    notice.textContent = "";
    if (e.target.name === "Need") {
      syncCategory();
      adapt();
      next.textContent = editing ? "Review" : "Next";
    }
  });
  // Let keyboard users explore choices without submitting on an arrow key.
  form.addEventListener("keydown", (e) => {
    if (!e.target.matches('.opts input[type="radio"]')) return;
    if (e.key === "Enter") {
      e.preventDefault();
      e.target.click();
    } else if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
    ) {
      e.preventDefault();
      const radios = $$("input", sets[briefStep]);
      const offset = ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1;
      radios[
        (radios.indexOf(e.target) + offset + radios.length) % radios.length
      ].focus();
    }
  });
  form.addEventListener("click", (e) => {
    if (e.target === next && briefStep === 1) {
      clearTimeout(advanceTimer);
      $$("[name=When]", form).forEach((input) => (input.checked = false));
    }
    if (!e.target.matches('.opts input[type="radio"]')) return;
    clearTimeout(advanceTimer);
    if (briefStep === 0 && !editing) contact.classList.add("focused-brief");
    advanceTimer = setTimeout(() => form.requestSubmit(), motionOK() ? 210 : 0);
  });
  back.onclick = () => {
    editing = false;
    clearTimeout(advanceTimer);
    transitionTo(briefStep - 1);
  };
  for (const button of $$(".edit", review))
    button.onclick = () => {
      editing = true;
      transitionTo(+button.dataset.step);
    };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (briefStep === 4 || leaving) return;
    const names = ["Need", null, "Product", "Name"];
    syncCategory();
    adapt();
    const reviewNow = editing || briefStep === 3;
    for (const i of reviewNow ? [0, 2, 3] : [briefStep]) {
      if (names[i] && !value(names[i])) {
        if (i !== briefStep) show(i);
        notice.textContent = [
          "Choose a project type to continue.",
          "",
          "Add a link or a short description.",
          "Enter your name to review the brief.",
        ][i];
        $("input,textarea", sets[i]).focus();
        return;
      }
    }
    if (!reviewNow) return transitionTo(briefStep + 1);
    editing = false;
    const body = [
      "Hi Ryan,",
      "",
      value("Need"),
      value("Product"),
      ...(value("When") ? ["Timing — " + value("When")] : []),
      "",
      [value("Name"), value("Company")].filter(Boolean).join(", "),
    ].join("\n");
    output.value = body;
    $(".mail", review).href =
      "mailto:pauldedumo@gmail.com?subject=" +
      encodeURIComponent(value("Need")) +
      "&body=" +
      encodeURIComponent(body);
    $("[role=status]", review).textContent = "";
    if (!completed) countEvent("brief_reviewed");
    completed = true;
    transitionTo(4);
  };
  $(".copy", review).onclick = async () => {
    const msg = $("[role=status]", review);
    try {
      await navigator.clipboard.writeText(output.value);
      msg.textContent = "Brief copied.";
      countEvent("brief_copied");
    } catch {
      output.focus();
      output.select();
      msg.textContent = "Text selected. Use Copy on your device.";
    }
  };
  adapt();
  show(0, false);
})();

function resolvePortfolioAnchor() {
  const target = new Map([
    ["#video", "first-ad"],
    ["#work", "qa-sample"],
    ["#rec", "testimonials"],
  ]).get(location.hash);
  if (target)
    document.getElementById(target).scrollIntoView({ behavior: "instant" });
}
window.addEventListener("load", resolvePortfolioAnchor);
window.addEventListener("hashchange", resolvePortfolioAnchor);

for (const link of document.querySelectorAll('#faq .faq-action[href^="#"]')) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    const panel = document.querySelector(link.hash);
    panel.focus({ preventScroll: true });
  });
}

// The rejected take plays only when visible. Reveal freezes the exact review frame.
(() => {
  const card = document.querySelector(".spot-card"),
    video = card.querySelector("video"),
    button = card.querySelector("#spot"),
    text = card.querySelector("#clue"),
    still = matchMedia("(prefers-reduced-motion:reduce)");
  let visible = false;
  const sync = () => {
    if (
      !visible ||
      document.hidden ||
      still.matches ||
      document.documentElement.classList.contains("paused") ||
      card.classList.contains("revealed")
    ) {
      video.pause();
      return;
    }
    if (!video.src) video.src = "media/phone.mp4";
    video.loop = true;
    video.play().catch(() => {});
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(card);
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  document.addEventListener("visibilitychange", sync);
  still.addEventListener("change", sync);
  const prompt = text.textContent;
  button.onclick = () => {
    const reveal = card.classList.toggle("revealed");
    button.setAttribute("aria-pressed", String(reveal));
    button.textContent = reveal ? "Try again" : "Reveal the issue";
    text.textContent = reveal
      ? "One handset is in the child’s hand. Another is still on the wall. I check product shots for the same kind of mismatch."
      : prompt;
    sync();
  };
  text.setAttribute("aria-live", "polite");
})();

for (const link of document.querySelectorAll(
  "footer a,.faq-action,.lead .direct",
)) {
  for (const node of [...link.childNodes]) {
    if (node.nodeType !== 3 || !node.textContent.trim()) continue;
    const label = node.textContent.trim(),
      roll = document.createElement("span");
    roll.className = "letter-roll";
    roll.setAttribute("aria-hidden", "true");
    link.setAttribute("aria-label", label);
    [...label].forEach((letter, i) => {
      const glyph = document.createElement("span");
      glyph.textContent = letter;
      glyph.dataset.echo = letter;
      glyph.style.transitionDelay = i * 18 + "ms";
      roll.append(glyph);
    });
    node.replaceWith(roll);
  }
}
