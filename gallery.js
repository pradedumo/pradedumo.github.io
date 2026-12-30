(() => {
  const grid = document.querySelector("#samples"),
    more = document.querySelector(".revealSamples"),
    extras = document.querySelector("#extraWork");
  const modal = document.querySelector("#screening"),
    player = modal.querySelector("video"),
    calm = matchMedia("(prefers-reduced-motion: reduce)");
  more.onclick = () => {
    const expand = more.getAttribute("aria-expanded") === "false";
    const y = more.getBoundingClientRect().top;
    more.setAttribute("aria-expanded", String(expand));
    more.textContent = expand ? "See less" : "See more";
    extras.inert = !expand;
    if (expand) {
      extras.firstElementChild.focus({ preventScroll: true });
      extras.firstElementChild.scrollIntoView({
        behavior: calm.matches ? "instant" : "smooth",
        block: "center",
      });
    } else
      scrollBy({
        top: more.getBoundingClientRect().top - y,
        behavior: "instant",
      });
  };
  grid.querySelectorAll("[data-movie]").forEach(
    (item) =>
      (item.onclick = () => {
        document.querySelector("#screenName").textContent =
          item.querySelector(".caption").textContent;
        player.src = item.dataset.movie;
        const caption = ["heels", "blinds", "budget", "vast"].find((name) =>
          item.classList.contains(name),
        );
        if (caption) {
          const track = document.createElement("track");
          Object.assign(track, {
            kind: "captions",
            label: "English",
            srclang: "en",
            src: "media/" + caption + ".vtt",
          });
          player.append(track);
        }
        modal.showModal();
        player.play().catch(() => {});
      }),
  );
  modal.querySelector("button").onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  modal.onclose = () => {
    player.pause();
    player.removeAttribute("src");
    player.replaceChildren();
    player.load();
  };
})();
(() => {
  const test = document.querySelector("#qa-sample");
  test.onclick = () => {
    const fixed = test.getAttribute("aria-pressed") === "false";
    test.setAttribute("aria-pressed", String(fixed));
    test.querySelector(".signal:last-child").classList.toggle("gap", !fixed);
    test.querySelector(".caption").textContent = fixed
      ? "Hold music restored"
      : "The missing hold music";
    test.querySelector(".badges span:last-child").textContent = fixed
      ? "Show issue"
      : "Show fix";
  };
})();
