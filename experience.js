(() => {
  const section = document.querySelector("#experience"),
    photos = [...section.querySelectorAll(".fan button")];
  const fine = matchMedia("(hover:hover) and (pointer:fine)");
  function show(photo) {
    for (const item of photos)
      item.setAttribute("aria-expanded", String(item === photo));
    if (!photo) return;
    const tip = photo.querySelector(".snapTip"),
      r = photo.getBoundingClientRect(),
      mid = r.left + r.width / 2;
    const edge = tip.offsetWidth / 2 + 9;
    tip.style.setProperty(
      "--shift",
      Math.max(edge - mid, Math.min(0, innerWidth - edge - mid)) + "px",
    );
    tip.classList.toggle("below", r.top < 69);
  }
  for (const item of photos) {
    item.onpointerenter = (e) => {
      if (e.pointerType === "mouse") show(item);
    };
    item.onpointerleave = (e) => {
      if (e.pointerType === "mouse") show(null);
    };
    item.onfocus = () => {
      if (item.matches(":focus-visible")) show(item);
    };
    item.onblur = () => show(null);
    item.onclick = (e) =>
      show(
        e.detail &&
          !fine.matches &&
          item.getAttribute("aria-expanded") === "true"
          ? null
          : item,
      );
  }
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#experience .fan")) show(null);
  });
  const preview = document.createElement("img");
  preview.className = "jobPreview";
  preview.alt = "";
  document.body.append(preview);
  const hide = () => preview.classList.remove("show");
  for (const row of section.querySelectorAll("summary[data-preview]")) {
    row.onpointermove = (e) => {
      if (!fine.matches || e.pointerType !== "mouse" || row.parentElement.open)
        return;
      if (preview.getAttribute("src") !== row.dataset.preview)
        preview.src = row.dataset.preview;
      preview.style.left = Math.min(innerWidth - 184, e.clientX + 16) + "px";
      preview.style.top =
        (e.clientY < 130 ? e.clientY + 18 : e.clientY - 114) + "px";
      preview.classList.add("show");
    };
    row.onpointerleave = hide;
    row.onclick = hide;
  }
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      show(null);
      hide();
    }
  });
  addEventListener("scroll", hide, { passive: true });
  addEventListener("resize", () => {
    show(null);
    hide();
  });
})();
