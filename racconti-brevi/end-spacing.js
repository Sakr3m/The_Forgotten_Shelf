/* Spazi del fondo di un racconto, misurati sulle lettere vere (il nero che si vede), uguali in ogni lingua e racconto:
   ultima riga → pallino 50, pallino → "Mi piace" 15, "Mi piace" → invito 25, invito → fondo 50 (px a 1920).
   Margini fissi non bastano: ascendenti e discendenti cambiano da una scritta all'altra. */
window.TFS_END_SPACING = function (els) {
  "use strict";
  var ctx = document.createElement("canvas").getContext("2d");

  /* linea di base di un elemento: un segnaposto alto zero messo all'inizio (prima riga) o in fondo (ultima riga) */
  function baseline(el, last) {
    var p = document.createElement("span");
    p.style.cssText = "display:inline-block;width:0;height:0";
    el.insertBefore(p, last ? null : el.firstChild);
    var y = p.getBoundingClientRect().top;
    el.removeChild(p);
    return y;
  }

  /* quanto l'inchiostro di `text` sale sopra e scende sotto la linea di base, col font di `el` */
  function ink(el, text) {
    var cs = window.getComputedStyle(el);
    ctx.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    var m = ctx.measureText(text);
    return { up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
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

  var name = els.end.querySelector(".rb__like-name");
  var share = els.end.querySelector(".rb__share");

  function shift(el, delta) {
    el.style.marginTop = (parseFloat(window.getComputedStyle(el).marginTop) + delta) + "px";
  }

  return {
    /* i tre spazi dentro la pagina */
    gaps: function () {
      [els.end, name, share].forEach(function (el) { el.style.marginTop = ""; });
      var k = window.innerWidth / 1920, last = els.rbody.lastElementChild;
      if (last) {
        var textEnd = baseline(last, true) + ink(last, lastLine(last)).down;
        shift(els.end, 50 * k - (els.like.getBoundingClientRect().top - textEnd));
      }
      var nameInk = ink(name, name.textContent);
      shift(name, 15 * k - (baseline(name) - nameInk.up - els.like.getBoundingClientRect().bottom));
      var shareInk = ink(share, share.textContent);
      shift(share, 25 * k - (baseline(share) - shareInk.up - (baseline(name) + nameInk.down)));
    },
    /* spazio in più in fondo perché sotto le lettere dell'invito restino 50 px */
    bottom: function () {
      var under = els.end.getBoundingClientRect().bottom - (baseline(share, true) + ink(share, share.textContent).down);
      return Math.max(0, 50 * window.innerWidth / 1920 - under) + "px";
    }
  };
};
