/* Generatore di mappe: i livelli e il tempo. world.layers dice per ogni livello se è libero (0), bloccato (1) o nascosto (2).
   M.shown(w) è quello che si disegna: tiene conto dei livelli nascosti, della stagione, senza toccare la mappa vera. */

(function (M) {
  "use strict";
  M.LAYERS = ["land", "stamps", "rivers", "roads", "names", "realms"];
  M.SEASONS = ["spring", "summer", "autumn", "winter"];
  M.ARTS = ["painted", "water", "atlas", "engrave"];
  M.art = "painted";

  M.state = function (w, k) { return (w && w.layers && w.layers[k]) || 0; };
  M.can = function (w, k) { return !M.state(w, k); };
  M.season = function (w) { return (w.time && w.time.season) || "spring"; };

  M.shown = function (w) {
    var hidden = function (k) { return M.state(w, k) === 2; };
    return {
      stamps: hidden("stamps") ? [] : w.stamps,
      rivers: hidden("rivers") ? [] : w.rivers,
      roads: hidden("roads") ? [] : w.roads,
      labels: hidden("names") ? [] : w.labels,
      realms: !hidden("realms")
    };
  };
})(window.TFS_MAP);
