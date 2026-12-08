const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll(".site-links a").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (link.getAttribute("aria-current") === "page") {
      scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    document.body.classList.add("is-leaving");
    setTimeout(() => location.assign(link.href), reducedMotion ? 0 : 260);
  });
});

// Back/forward cache restores the body after the exit transition.
addEventListener("pageshow", () =>
  document.body.classList.remove("is-leaving"),
);

document.querySelectorAll(".case-card").forEach((card) => {
  card.addEventListener("toggle", () => {
    if (!card.open) return;
    document.querySelectorAll(".case-card[open]").forEach((other) => {
      if (other !== card) other.open = false;
    });
  });
});
