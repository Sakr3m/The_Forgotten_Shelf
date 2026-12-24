/* Generatore di mappe: i livelli e il tempo. world.layers dice per ogni livello se è libero (0), bloccato (1) o nascosto (2).
   M.shown(w) è quello che si disegna: tiene conto dei livelli nascosti, della stagione e dell'epoca, senza toccare la mappa vera. */

(function (M) {
  "use strict";
  M.LAYERS = ["land", "stamps", "rivers", "roads", "names", "realms"];
  M.SEASONS = ["spring", "summer", "autumn", "winter"];
  M.ERAS = ["today", "war", "millennia"];
  M.ARTS = ["painted", "water", "atlas", "engrave"];
  M.art = "painted";

  M.state = function (w, k) { return (w && w.layers && w.layers[k]) || 0; };
  M.can = function (w, k) { return !M.state(w, k); };
  M.season = function (w) { return (w.time && w.time.season) || "spring"; };
  M.era = function (w) { return (w.time && w.time.era) || "today"; };

  // una sorte fissa per ogni elemento: cambiando epoca e tornando indietro cadono sempre gli stessi
  function lot(s) { return M.rng(Math.imul(Math.round(s.x), 73856093) ^ Math.imul(Math.round(s.y), 19349663))(); }
  // quanti di quegli elementi vanno in rovina, epoca per epoca
  var FALLS = {
    war: { city: 0.55, village: 0.65, castle: 0.5, tower: 0.5, temple: 0.35, mill: 0.6, port: 0.5, camp: 0.8, belltower: 0.5, lighthouse: 0.3, bridge: 0.6 },
    millennia: { city: 0.85, village: 0.9, castle: 0.85, tower: 0.85, temple: 0.7, mill: 1, port: 0.9, camp: 1, belltower: 0.9, lighthouse: 0.8, bridge: 0.75, mine: 0.6 }
  };
  function aged(list, era) {
    var falls = FALLS[era];
    if (!falls) return list;
    var out = [];
    list.forEach(function (s) {
      var p = falls[s.t];
      if (!p || lot(s) >= p) return out.push(s);
      // accampamenti, mulini e ponti spariscono; il resto lascia le sue rovine
      if (s.t === "camp" || s.t === "bridge" || s.t === "mill") return;
      out.push({ t: "ruins", x: s.x, y: s.y, s: s.s * (s.t === "city" ? 1.3 : 1), v: s.v, name: s.name });
    });
    return out;
  }

  M.shown = function (w) {
    var era = M.era(w), hidden = function (k) { return M.state(w, k) === 2; };
    return {
      stamps: hidden("stamps") ? [] : aged(w.stamps, era),
      rivers: hidden("rivers") ? [] : w.rivers,
      roads: hidden("roads") || era === "millennia" ? [] : w.roads,
      labels: hidden("names") ? [] : w.labels,
      realms: !hidden("realms") && era !== "millennia"
    };
  };
})(window.TFS_MAP);
