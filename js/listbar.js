/* Barra di scorrimento delle liste nelle colonne (Racconti brevi e Libri): il cursore dice quanta parte si vede;
   si trascina, e un clic sulla guida salta lì. Aspetto in css/listbar.css.
   TFS_LISTBAR(lista, barra) restituisce la funzione da richiamare quando cambia il contenuto della lista. */
window.TFS_LISTBAR = function (list, bar) {
  var thumb = bar.querySelector(".lbar__thumb");
  var grab = null; // distanza tra il puntatore e la cima del cursore mentre si trascina

  function update() {
    var all = list.scrollHeight || 1, seen = list.clientHeight;
    var size = Math.min(1, seen / all), pos = all > seen ? list.scrollTop / (all - seen) : 0;
    thumb.style.height = size * 100 + "%";
    thumb.style.top = pos * (1 - size) * 100 + "%";
    list.classList.toggle("has-more", list.scrollTop + seen < list.scrollHeight - 1);
  }

  function dragTo(y) {
    var box = bar.getBoundingClientRect(), free = box.height - thumb.offsetHeight;
    if (free <= 0) return;
    list.scrollTop = (y - box.top - grab) / free * (list.scrollHeight - list.clientHeight);
  }

  bar.addEventListener("pointerdown", function (e) {
    var t = thumb.getBoundingClientRect();
    grab = e.target === thumb ? e.clientY - t.top : t.height / 2;
    bar.setPointerCapture(e.pointerId);
    bar.classList.add("is-drag");
    dragTo(e.clientY);
    e.preventDefault();
  });
  bar.addEventListener("pointermove", function (e) { if (grab !== null) dragTo(e.clientY); });
  ["pointerup", "pointercancel"].forEach(function (type) {
    bar.addEventListener(type, function () { grab = null; bar.classList.remove("is-drag"); });
  });
  list.addEventListener("scroll", update);
  window.addEventListener("resize", update);
  if (document.fonts) document.fonts.ready.then(update); // con i caratteri veri le altezze possono cambiare
  return update;
};
