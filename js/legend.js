/* Legenda dei pulsanti del menu iniziale: passando il mouse su "Lavori in corso" compare un fumetto che spiega i due tipi di pulsante
   (acceso con riflesso = pagina completa, acceso senza riflesso = in costruzione).
   I pulsanti barrati (pagine in arrivo) si vedono solo con la password (js/others.js), quindi non stanno in legenda.
   Si usa solo nella schermata iniziale (index.html). I testi sono in js/i18n/: legend.full, legend.wip. */

(function () {
  var label = document.querySelector(".site-footer > p");
  if (!label) return;

  label.classList.add("legend-trigger");

  var tip = document.createElement("div");
  tip.className = "legend-tip";
  tip.setAttribute("aria-hidden", "true");
  document.body.appendChild(tip);

  function t(key) {
    return window.TFS_T ? window.TFS_T(key) : "";
  }

  function fill() {
    tip.textContent = "";
    ["legend.full", "legend.wip"].forEach(function (key) {
      var line = document.createElement("p");
      line.textContent = t(key);
      tip.appendChild(line);
    });
  }

  function place() {
    var r = label.getBoundingClientRect();
    var w = tip.offsetWidth;
    var margin = window.TFS_DEVICE.box().w * 0.0104; // 20 px a 1920
    var left = r.left + r.width / 2 - w / 2;
    var page = window.TFS_DEVICE.box();
    left = Math.max(page.x + margin, Math.min(page.x + page.w - w - margin, left));
    tip.style.left = left - page.x + "px";
    tip.style.bottom = (window.innerHeight - r.top + window.TFS_DEVICE.box().w * 0.0078) + "px"; // 15 px sopra la scritta
    tip.style.setProperty("--ax", (r.left + r.width / 2 - left) + "px"); // la codina punta al centro della scritta
  }

  label.addEventListener("mouseenter", function () {
    label.classList.add("is-seen"); // quando il mouse se ne va, il ciclo della scritta riparte da ferma e visibile
    fill();
    place();
    tip.classList.add("is-on");
    // il corsivo si scarica solo ora (e solo la parte che serve alla lingua); poi il fumetto si risistema, perché la misura può cambiare
    if (document.fonts && document.fonts.load) {
      document.fonts.load('italic 400 15px "Playfair Display"', tip.textContent).then(function () {
        if (tip.classList.contains("is-on")) place();
      });
    }
  });
  label.addEventListener("mouseleave", function () {
    tip.classList.remove("is-on");
  });
  window.addEventListener("resize", function () { if (tip.classList.contains("is-on")) place(); });
})();
