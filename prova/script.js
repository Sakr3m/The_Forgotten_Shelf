// Bivio fra le due parti del generatore: Vignetta e Personaggi (cast.js e panel.js).
(function () {
  const choice = document.getElementById("pv-choice");
  const part = document.getElementById("pv-part");

  function mark(name) {
    part.dataset.part = name;
    part.querySelectorAll(".pv__tab").forEach((t) => t.setAttribute("aria-current", t.dataset.part === name));
    part.querySelectorAll(".pv__view").forEach((v) => { v.hidden = v.dataset.view !== name; });
    document.dispatchEvent(new CustomEvent("pv:show", { detail: name }));
  }

  // dal bivio a una parte: 1 secondo in uscita e 1 in entrata
  choice.querySelectorAll(".pv__door").forEach((door) => {
    door.addEventListener("click", () => {
      mark(door.dataset.part);
      choice.classList.add("is-out");
      const wait = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fade-ms")) || 0;
      setTimeout(() => {
        choice.hidden = true;
        part.classList.add("is-out");
        part.hidden = false;
        part.getBoundingClientRect(); // fa partire la dissolvenza in entrata
        part.classList.remove("is-out");
      }, wait);
    });
  });
  part.querySelectorAll(".pv__tab").forEach((t) => t.addEventListener("click", () => mark(t.dataset.part)));
})();
