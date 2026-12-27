/* Fine capitolo del libro: il cuore "Mi piace" tra due righe, sotto l'invito a condividere e sostenere e poi il capitolo successivo (nell'ultimo
   capitolo niente pulsante). Dove vanno lo decide reader.js: sotto il testo, o al centro della pagina di fronte.
   I mi piace usano lo stesso Worker e la stessa memoria del browser di Racconti brevi: un ID per capitolo, uguale in tutte le lingue. */

window.TFS_CHAPTER_END = function (book) {
  var LIKES_KEY = "tfs.likes";
  var cfg = window.TFS_CONFIG.likes;
  var likes = {};
  var totals = {};   // mi piace di tutti, per ID
  var clicks = {};   // clic fatti, per non sovrascrivere con un totale chiesto prima
  var sending = {};  // un clic alla volta per capitolo
  try { likes = JSON.parse(window.localStorage.getItem(LIKES_KEY)) || {}; } catch (e) { /* ignora */ }

  function tr(key) { return (window.TFS_T && window.TFS_T(key)) || ""; }
  function el(tag, className, key) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (key) { node.setAttribute("data-i18n", key); node.textContent = tr(key); }
    return node;
  }

  function paintOne(button) {
    var id = button.getAttribute("data-like");
    button.setAttribute("aria-pressed", likes[id] ? "true" : "false");
    var count = button.parentNode.parentNode.querySelector(".bk__like-n");
    count.textContent = totals[id] > 0 ? " \u00b7 " + totals[id].toLocaleString(document.documentElement.lang) : "";
  }
  function paint() { Array.prototype.forEach.call(book.querySelectorAll(".bk__like"), paintOne); }

  function load() {
    var before = Object.assign({}, clicks);
    window.fetch(cfg.totals, { cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (data) {
        Object.keys(data).forEach(function (id) {
          if (!sending[id] && clicks[id] === before[id]) totals[id] = data[id];
        });
        paint();
      })
      .catch(function () { /* senza totali resta solo la scritta */ });
  }

  function set(id, on) {
    if (totals[id] !== undefined) totals[id] = Math.max(0, totals[id] + (on ? 1 : -1));
    try { likes = JSON.parse(window.localStorage.getItem(LIKES_KEY)) || likes; } catch (e) { /* ignora */ }
    if (on) likes[id] = 1;
    else delete likes[id];
    try { window.localStorage.setItem(LIKES_KEY, JSON.stringify(likes)); } catch (e) { /* ignora */ }
    paint();
  }

  function toggle(button) {
    var id = button.getAttribute("data-like");
    if (sending[id]) return;
    var on = !likes[id];
    sending[id] = true;
    clicks[id] = (clicks[id] || 0) + 1;
    set(id, on); // il cuore cambia subito; se l'invio fallisce torna com'era
    window.fetch(cfg.endpoint, { method: "POST", body: JSON.stringify({ id: id, liked: on }), keepalive: true })
      .then(function (res) { if (!res.ok) throw new Error(res.status); })
      .catch(function () { set(id, !on); })
      .then(function () { delete sending[id]; });
  }

  /* `next`: chiave del capitolo successivo ("" nell'ultimo). `alone`: su una pagina tutta sua, al centro */
  function build(id, next, alone) {
    var node = el("div", "bk__finish" + (alone ? " bk__finish--page" : "") + (next ? "" : " bk__finish--last"));
    var like = el("div", "bk__likebox");
    var line = el("div", "bk__likeline");
    var button = el("button", "bk__like");
    button.type = "button";
    button.setAttribute("data-like", id);
    button.setAttribute("data-i18n-label", "rb.like");
    button.setAttribute("aria-label", tr("rb.like"));
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z"/></svg>';
    line.appendChild(button);
    like.appendChild(line);
    var name = el("span", "bk__like-name");
    name.appendChild(el("span", "", "rb.like"));
    name.appendChild(el("span", "bk__like-n"));
    like.appendChild(name);
    node.appendChild(like);
    node.appendChild(el("p", "bk__share", "rb.share")); // invito a condividere e sostenere: sempre in vista, sotto il mi piace
    if (next) {
      var go = el("button", "bk__goto");
      go.type = "button";
      go.setAttribute("data-chapter", next);
      go.disabled = !!document.querySelector('.bk__option[data-key="' + next + '"][data-off]'); // capitolo spento per ora
      go.appendChild(el("span", "", next));
      var arrow = el("span", "bk__goto-arrow");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "\u2192";
      go.appendChild(arrow);
      node.appendChild(go);
    }
    paintOne(button);
    return node;
  }

  return { build: build, toggle: toggle, load: load };
};
