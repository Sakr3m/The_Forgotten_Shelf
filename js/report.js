/* Finestra "Report, bug e proposte" (tutte le pagine): il pallino in basso a sinistra apre il modulo, che arriva su Discord
   tramite il Worker Cloudflare (indirizzo in js/config.js; il webhook sta solo lì, come segreto). La nota scritta è
   obbligatoria, le immagini facoltative. Apertura e chiusura in js/overlay.js, testi report.*, aspetto in css/report.css. */

(function () {
  var MAX_IMAGES = 3, MAX_SIDE = 1920, MAX_CHARS = 2000;
  var images = []; // [{ blob, url }]
  var sending = false;
  var els = {};
  var texts = []; // [elemento, chiave, attributo]
  var status = ""; // chiave del messaggio in basso

  function make(tag, className, parent, key, attr) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (key) texts.push([el, key, attr]);
    if (parent) parent.appendChild(el);
    return el;
  }
  function say(key, good) {
    status = key;
    els.status.textContent = key ? window.TFS_T(key) : "";
    els.status.classList.toggle("is-good", !!good);
  }
  function ready() {
    var ok = !!els.text.value.trim() && !sending;
    els.send.setAttribute("aria-disabled", ok ? "false" : "true");
    els.add.disabled = images.length >= MAX_IMAGES;
  }

  function thumbs() {
    els.thumbs.textContent = "";
    images.forEach(function (one, i) {
      var box = make("div", "rp__thumb", els.thumbs);
      make("img", "", box).src = one.url;
      var x = make("button", "rp__remove", box);
      x.type = "button";
      x.setAttribute("aria-label", window.TFS_T("report.remove"));
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      x.addEventListener("click", function () {
        URL.revokeObjectURL(one.url);
        images.splice(i, 1);
        thumbs();
        say("");
      });
    });
    ready();
  }

  // ogni immagine si ridimensiona e diventa JPEG nel browser: pesa poco e perde i dati nascosti della foto
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * k));
        c.height = Math.max(1, Math.round(img.naturalHeight * k));
        var g = c.getContext("2d");
        g.fillStyle = "#000";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) { blob ? resolve(blob) : reject(); }, "image/jpeg", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }

  function addFiles(list) {
    var files = Array.prototype.filter.call(list || [], function (f) { return f; });
    if (!files.length || sending) return;
    say("");
    files.reduce(function (chain, file) {
      return chain.then(function () {
        if (images.length >= MAX_IMAGES) return say("report.tooMany");
        return shrink(file).then(function (blob) {
          images.push({ blob: blob, url: URL.createObjectURL(blob) });
          thumbs();
        }, function () { say("report.badImage"); });
      });
    }, Promise.resolve());
  }

  function send(e) {
    e.preventDefault();
    if (sending) return;
    var text = els.text.value.trim();
    if (!text) {
      say("report.empty");
      els.text.focus();
      return;
    }
    var data = new FormData();
    data.append("description", text);
    // nelle pagine interne si manda il nome della cartella, nella home "index.html"
    data.append("page", document.body.hasAttribute("data-shell") ?
      window.location.pathname.replace(/index\.html$/, "").split("/").filter(Boolean).slice(-1)[0] || "" : "index.html");
    data.append("lang", document.documentElement.lang || "");
    data.append("userAgent", navigator.userAgent);
    data.append("website", els.trap.value); // campo nascosto: lo compilano solo i programmi automatici
    images.forEach(function (one, i) { data.append("image", one.blob, "immagine-" + (i + 1) + ".jpg"); });
    sending = true;
    ready();
    say("report.sending");
    fetch(window.TFS_CONFIG.report.endpoint, { method: "POST", body: data }).then(function (res) {
      sending = false;
      if (res.status === 429) return say("report.wait");
      if (!res.ok) return say("report.fail");
      els.text.value = "";
      images.forEach(function (one) { URL.revokeObjectURL(one.url); });
      images = [];
      thumbs();
      say("report.ok", true);
    }, function () {
      sending = false;
      say("report.fail");
    }).then(ready);
  }

  window.TFS_OVERLAY({
    button: "report-button",
    onlyButton: document.documentElement.classList.contains("is-phone"), // al telefono si chiude solo con la X, come Steam
    enabled: true,
    className: "rp",
    build: function (root) {
      var box = make("form", "rp__box", root);
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "rp-title");
      box.noValidate = true;
      make("h2", "rp__title", box, "report.label").id = "rp-title";
      make("p", "rp__lead", box, "report.lead");
      els.text = make("textarea", "rp__text", box, "report.placeholder", "placeholder");
      els.text.maxLength = MAX_CHARS;
      texts.push([els.text, "report.placeholder", "aria-label"]);
      make("p", "rp__note", box, "report.required");
      var row = make("div", "rp__images", box);
      els.add = make("button", "rp__button", row, "report.addImages");
      els.add.type = "button";
      els.file = make("input", "", row);
      els.file.type = "file";
      els.file.accept = "image/*";
      els.file.multiple = true;
      els.file.hidden = true;
      els.thumbs = make("div", "rp__thumbs", row);
      els.trap = make("input", "rp__trap", box);
      els.trap.type = "text";
      els.trap.name = "website";
      els.trap.tabIndex = -1;
      els.trap.autocomplete = "off";
      els.trap.setAttribute("aria-hidden", "true");
      els.send = make("button", "rp__button rp__send", box, "report.send");
      els.send.type = "submit";
      els.status = make("p", "rp__status", box);
      els.status.setAttribute("role", "status");

      box.addEventListener("submit", send);
      els.text.addEventListener("input", function () { if (status !== "report.sending") say(""); ready(); });
      els.add.addEventListener("click", function () { els.file.click(); });
      els.file.addEventListener("change", function () {
        addFiles(Array.prototype.slice.call(els.file.files));
        els.file.value = "";
      });
      // una schermata si può anche incollare (Ctrl+V) o trascinare sul riquadro
      box.addEventListener("paste", function (e) {
        var files = Array.prototype.map.call((e.clipboardData || {}).items || [], function (i) { return i.kind === "file" ? i.getAsFile() : null; }).filter(Boolean);
        if (files.length) { e.preventDefault(); addFiles(files); }
        e.stopPropagation(); // le pagine-strumento hanno il loro "incolla": non deve arrivargli
      });
      root.addEventListener("dragover", function (e) { e.preventDefault(); e.stopPropagation(); });
      root.addEventListener("drop", function (e) {
        e.preventDefault();
        e.stopPropagation();
        addFiles(Array.prototype.slice.call(e.dataTransfer.files));
      });
      ready();
      return els.text;
    },
    render: function () {
      texts.forEach(function (x) {
        var value = window.TFS_T(x[1]) || "";
        if (x[2]) x[0].setAttribute(x[2], value);
        else x[0].textContent = value;
      });
      say(status, status === "report.ok");
      thumbs();
    },
    closed: function () { if (status === "report.ok") say(""); }
  });
})();
