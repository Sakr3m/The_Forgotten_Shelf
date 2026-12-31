/* Due dita sulla mappa, in modifica: si ingrandisce e si sposta, senza disegnare. */
(function () {
  "use strict";
  var E = window.TFS_MAP_ED;
  if (!E) return;
  var fingers = {}, last = null, pinched = false;

  function pair() {
    var ids = Object.keys(fingers);
    if (ids.length < 2) return null;
    var a = fingers[ids[0]], b = fingers[ids[1]];
    return { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  }
  // in cattura sulla finestra: finché le dita sono due gli strumenti non sentono niente
  function on(type, run) {
    window.addEventListener(type, function (e) {
      if (e.pointerType === "touch") run(e);
    }, true);
  }
  on("pointerdown", function (e) {
    if (e.target !== E.canvas || !E.editing()) return;
    if (e.isPrimary) { fingers = {}; pinched = false; } // un tocco nuovo: via quelli rimasti appesi
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var now = pair();
    if (!now) return;
    if (!pinched) {
      E.abort();
      if (E.abortSelect) E.abortSelect();
      pinched = true;
    }
    last = now;
    e.preventDefault();
    e.stopPropagation();
  });
  on("pointermove", function (e) {
    if (!fingers[e.pointerId]) return;
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (!pinched) return;
    e.stopPropagation();
    var now = pair();
    if (!now) return;
    E.zoomAt(last, now, now.far / last.far);
    last = now;
  });
  function lift(e) {
    if (!fingers[e.pointerId]) return;
    delete fingers[e.pointerId];
    last = pair();
    if (pinched) e.stopPropagation();
  }
  on("pointerup", lift);
  on("pointercancel", lift);
})();
