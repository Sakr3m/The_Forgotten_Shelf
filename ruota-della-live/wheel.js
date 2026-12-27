/* Ruota della Live: disegno della ruota sul canvas. Il giro non ridisegna nulla: script.js ruota il canvas già disegnato.
   Lo spicchio 0 parte in alto e si va in senso orario. */
window.TFS_WHEEL = (function () {
  var COLORS = ["#8f0f1a", "#a8772a", "#2b5a94", "#1f6f66", "#7a2464", "#99481c", "#4a3a86", "#8a4560"];
  var GOLD = "#d9c58a";

  function colorOf(i, n) {
    // l'ultimo spicchio non deve avere lo stesso colore del primo, che gli sta accanto
    if (i === n - 1 && n > 1 && i % COLORS.length === 0) return COLORS[COLORS.length / 2];
    return COLORS[i % COLORS.length];
  }

  // testo accorciato con i puntini se non ci sta
  function fit(g, text, max) {
    if (g.measureText(text).width <= max) return text;
    var lo = 0, hi = text.length;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (g.measureText(text.slice(0, mid) + "\u2026").width <= max) lo = mid;
      else hi = mid - 1;
    }
    return text.slice(0, lo) + "\u2026";
  }

  function draw(canvas, names, emptyText) {
    var ratio = window.devicePixelRatio || 1;
    var side = Math.round(canvas.clientWidth * ratio);
    if (!side) return;
    canvas.width = canvas.height = side;
    var g = canvas.getContext("2d");
    var c = side / 2, edge = 2 * ratio, r = c - edge;
    var n = names.length;
    var font = '"Cormorant Garamond", ' + getComputedStyle(document.body).fontFamily;

    g.translate(c, c);
    var step = Math.PI * 2 / (n || 1);
    for (var i = 0; i < n; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2);
      g.closePath();
      g.fillStyle = colorOf(i, n);
      g.fill();
      if (n > 1 && n <= 200) {
        g.strokeStyle = "rgba(0, 0, 0, 0.6)";
        g.lineWidth = ratio;
        g.stroke();
      }
    }

    // i nomi, dal bordo verso il centro; con troppe voci non si leggerebbero e si lasciano alla scritta sotto la ruota
    var size = Math.min(r * 0.08, r * 0.85 * step * 0.8);
    if (n && size >= 9 * ratio) {
      g.fillStyle = "#fff6e0";
      g.font = "700 " + size + "px " + font;
      g.textAlign = "right";
      g.textBaseline = "middle";
      for (var j = 0; j < n; j++) {
        g.save();
        g.rotate((j + 0.5) * step - Math.PI);
        g.rotate(Math.PI / 2);
        g.fillText(fit(g, names[j], r * 0.68), r * 0.94, 0);
        g.restore();
      }
    }

    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.strokeStyle = GOLD;
    g.lineWidth = edge;
    g.stroke();

    if (!n) {
      g.fillStyle = GOLD;
      g.font = "700 " + r * 0.08 + "px " + font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(fit(g, emptyText, r * 1.7), 0, -r * 0.5);
    }
  }

  return { draw: draw };
})();
