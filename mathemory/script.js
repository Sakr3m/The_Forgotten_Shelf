/* Mathemory: dalla schermata iniziale alla home dei giochi (click, Invio o Spazio) */

(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var page = document.getElementById("page");

  function enter() {
    page.classList.add("is-entered");
    document.body.classList.add("is-entered"); // compaiono anche lettore, pallini e barra
  }

  page.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest && e.target.closest(".lang, .music, .round-link, button, a, input, [role=slider]")) return;
    if (page.classList.contains("is-entered")) return;
    e.preventDefault();
    enter();
  });
})();
