/* Spazi del fondo di un racconto, misurati sulle lettere vere (il nero che si vede), uguali in ogni lingua e racconto:
   ultima riga → pallino 50, pallino → "Mi piace" 15, "Mi piace" → invito 25, invito → fondo 50 (px a 1920).
   Margini fissi non bastano: ascendenti e discendenti cambiano da una scritta all'altra. */
window.TFS_END_SPACING = function (els) {
  "use strict";
  var ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

  /* linea di base di un elemento: un segnaposto alto zero messo all'inizio (prima riga) o in fondo (ultima riga) */
  function baseline(el, last) {
    var p = document.createElement("span");
    p.style.cssText = "display:inline-block;width:0;height:0";
    el.insertBefore(p, last ? null : el.firstChild);
    var y = p.getBoundingClientRect().top;
    el.removeChild(p);
    return Math.round(y); // il browser appoggia le lettere su un pixel intero
  }

  /* Righe di pixel che `text` accende sopra e sotto la linea di base, col font di `el`: lo si disegna fuori schermo
     e si contano le righe visibili (le sfumature troppo deboli sul nero non contano) */
  function ink(el, text) {
    var cs = window.getComputedStyle(el), size = parseFloat(cs.fontSize);
    var font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    ctx.font = font;
    var w = Math.max(1, Math.ceil(ctx.measureText(text).width + size * 2)), h = Math.ceil(size * 3), base = Math.ceil(size * 2);
    ctx.canvas.width = w;
    ctx.canvas.height = h; // cambiare misura azzera anche il contesto
    ctx.font = font;
    ctx.fillStyle = "#fff";
    ctx.fillText(text, size, base);
    var d = ctx.getImageData(0, 0, w, h).data, top = null, bottom = null;
    for (var i = 3; i < d.length; i += 4) {
      if (d[i] < 107) continue; // 42% di copertura
      var y = Math.floor((i >> 2) / w);
      if (top === null) top = y;
      bottom = y;
    }
    return top === null ? { up: 0, down: 0 } : { up: base - top, down: bottom + 1 - base };
  }

  /* solo i caratteri dell'ultima riga (le discendenti delle righe sopra non contano) */
  function lastLine(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    var range = document.createRange(), text = "", bottom = null;
    for (var i = nodes.length - 1; i >= 0; i--) {
      for (var j = nodes[i].length - 1; j >= 0; j--) {
        range.setStart(nodes[i], j);
        range.setEnd(nodes[i], j + 1);
        var box = range.getBoundingClientRect();
        if (!box.height) continue;
        if (bottom === null) bottom = box.bottom;
        else if (box.bottom < bottom - box.height / 2) return text;
        text = nodes[i].data.charAt(j) + text;
      }
    }
    return text;
  }

  /* un pixel di sfumatura che il disegno fuori schermo non vede, verificato sullo schermo: [sopra l'invito, sotto] */
  var NUDGE = { it: [1, 0], ru: [1, -1] };
  function nudge(i) { return (NUDGE[document.documentElement.lang] || [0, 0])[i]; }

  var name = els.end.querySelector(".rb__like-name");
  var share = els.end.querySelector(".rb__share");

  function shift(el, delta) {
    el.style.marginTop = (parseFloat(window.getComputedStyle(el).marginTop) + delta) + "px";
  }

  return {
    /* i tre spazi dentro la pagina */
    gaps: function () {
      [els.end, name, share].forEach(function (el) { el.style.marginTop = ""; });
      var k = window.TFS_DEVICE.box().w / 1920, last = els.rbody.lastElementChild;
      if (last) {
        var textEnd = baseline(last, true) + ink(last, lastLine(last)).down;
        shift(els.end, 50 * k - (Math.round(els.like.getBoundingClientRect().top) - textEnd));
      }
      var nameInk = ink(name, name.textContent);
      shift(name, 15 * k - (baseline(name) - nameInk.up - Math.round(els.like.getBoundingClientRect().bottom)));
      var shareInk = ink(share, share.textContent);
      shift(share, 25 * k + nudge(0) - (baseline(share) - shareInk.up - (baseline(name) + nameInk.down)));
    },
    /* spazio in più in fondo perché sotto le lettere dell'invito restino 50 px */
    bottom: function () {
      var under = els.end.getBoundingClientRect().bottom - (baseline(share, true) + ink(share, share.textContent).down);
      return Math.max(0, 50 * window.TFS_DEVICE.box().w / 1920 + nudge(1) - under) + "px";
    }
  };
};
