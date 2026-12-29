/* Editor di immagini, file che entrano ed escono: apertura, esportazione nei vari formati, progetto, conversione di più file.
   PNG, JPEG e WebP li scrive il browser; AVIF il codificatore in ../assets/avif/ (libavif, si scarica solo quando serve);
   BMP, GIF, TIFF e ICO sono scritti qui sotto. Niente passa da un server. */
(function () {
  "use strict";
  var IE = window.IE;
  if (!IE) return;

  var MAX = 8000; // lato massimo: oltre, il browser resta senza memoria

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  function baseName(s) { return String(s || "").replace(/\.[^.]*$/, "").replace(/[\\/:*?"<>|]/g, "") || "image"; }

  /* ---------- lettura ---------- */
  function decode(file) {
    var url = URL.createObjectURL(file);
    return new Promise(function (ok, no) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 1024, h = img.naturalHeight || 1024, k = Math.min(1, MAX / Math.max(w, h));
        var c = IE.canvas(w * k, h * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("format")); };
      img.src = url;
    });
  }
  // apre un'immagine come documento nuovo, oppure la aggiunge come livello
  IE.openImage = function (file, asLayer) {
    if (/\.tfsimg$/i.test(file.name || "")) return IE.openProject(file);
    return decode(file).then(function (c) {
      var name = baseName(file.name);
      if (asLayer) {
        var l = IE.layer(name, c, { x: Math.round((IE.doc.w - c.width) / 2), y: Math.round((IE.doc.h - c.height) / 2) });
        IE.addLayer(l);
        return;
      }
      IE.confirm(function () {
        IE.name = name;
        var l = IE.layer(name, c);
        IE.doc = { w: c.width, h: c.height, layers: [l], active: l.id };
        IE.reset();
        IE.fit();
        IE.save();
      });
    }).catch(function () { IE.toast("ie.badFile"); });
  };

  /* ---------- progetto (tutti i livelli) ---------- */
  IE.saveProject = function () {
    IE.pack(function (c) { return Promise.resolve(c.toDataURL("image/png")); }).then(function (data) {
      download(new Blob([JSON.stringify(data)], { type: "application/json" }), baseName(IE.name) + ".tfsimg");
      IE.dirty = false;
      IE.save();
    });
  };
  IE.openProject = function (file) {
    return file.text().then(function (text) {
      var data = JSON.parse(text);
      IE.confirm(function () {
        IE.unpack(data, function (url) {
          if (!/^data:image\/png;base64,/.test(url)) return Promise.reject(new Error("file"));
          return window.fetch(url).then(function (r) { return r.blob(); }).then(IE.canvasOf);
        }).then(function () { IE.name = baseName(file.name); IE.fit(); IE.save(); }).catch(function () { IE.toast("ie.badFile"); });
      });
    }).catch(function () { IE.toast("ie.badFile"); });
  };

  /* ---------- scrittura ---------- */
  function pixels(c) { return c.getContext("2d").getImageData(0, 0, c.width, c.height); }

  var avif = null;
  function encodeAvif(c, q) {
    if (!avif) {
      var base = new URL("../assets/avif/", window.location.href).href;
      avif = import(base + "avif_enc.js").then(function (m) { return m.default({ noInitialRun: true }); });
      avif.catch(function () { avif = null; });
    }
    return avif.then(function (mod) {
      var img = pixels(c);
      var out = mod.encode(new Uint8Array(img.data.buffer), c.width, c.height, {
        quality: q, qualityAlpha: -1, denoiseLevel: 0, tileColsLog2: 0, tileRowsLog2: 0, speed: 8, subsample: q >= 90 ? 3 : 1,
        chromaDeltaQ: false, sharpness: 0, tune: 0, enableSharpYUV: false, bitDepth: 8, lossless: false
      });
      if (!out) throw new Error("avif");
      return new Blob([out], { type: "image/avif" });
    });
  }

  function bmp(c) { // 24 bit, righe dal basso
    var d = pixels(c).data, w = c.width, h = c.height, row = (w * 3 + 3) & ~3;
    var buf = new ArrayBuffer(54 + row * h), v = new DataView(buf), u = new Uint8Array(buf);
    u[0] = 66; u[1] = 77;
    v.setUint32(2, buf.byteLength, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true);
    v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true);
    v.setUint32(34, row * h, true); v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4, o = 54 + (h - 1 - y) * row + x * 3;
      u[o] = d[i + 2]; u[o + 1] = d[i + 1]; u[o + 2] = d[i];
    }
    return new Blob([buf], { type: "image/bmp" });
  }

  function tiff(c) { // RGBA non compresso
    var d = pixels(c).data, w = c.width, h = c.height, n = 11, ifd = 8, extra = ifd + 2 + n * 12 + 4, data = extra + 8;
    var buf = new ArrayBuffer(data + d.length), v = new DataView(buf);
    v.setUint16(0, 0x4949, true); v.setUint16(2, 42, true); v.setUint32(4, ifd, true); v.setUint16(ifd, n, true);
    var at = ifd + 2;
    function tag(id, type, count, value) {
      v.setUint16(at, id, true); v.setUint16(at + 2, type, true); v.setUint32(at + 4, count, true);
      if (type === 3 && count === 1) v.setUint16(at + 8, value, true); else v.setUint32(at + 8, value, true);
      at += 12;
    }
    tag(256, 4, 1, w); tag(257, 4, 1, h); tag(258, 3, 4, extra); tag(259, 3, 1, 1); tag(262, 3, 1, 2);
    tag(273, 4, 1, data); tag(277, 3, 1, 4); tag(278, 4, 1, h); tag(279, 4, 1, d.length); tag(284, 3, 1, 1); tag(338, 3, 1, 2);
    for (var i = 0; i < 4; i++) v.setUint16(extra + i * 2, 8, true);
    new Uint8Array(buf, data).set(d);
    return new Blob([buf], { type: "image/tiff" });
  }

  // GIF: 255 colori scelti dall'immagine (taglio mediano) più il trasparente, poi compressione LZW
  function gif(c) {
    var d = pixels(c).data, w = c.width, h = c.height, hist = new Map();
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] >= 128) {
      var key = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3;
      hist.set(key, (hist.get(key) || 0) + 1);
    }
    var all = [];
    hist.forEach(function (n, k) { all.push([k >> 10, k >> 5 & 31, k & 31, n, k]); });
    var boxes = all.length ? [all] : [];
    while (boxes.length < 255) {
      var best = -1, axis = 0, score = 0;
      boxes.forEach(function (b, j) {
        if (b.length < 2) return;
        for (var a = 0; a < 3; a++) {
          var lo = 31, hi = 0, n = 0;
          b.forEach(function (p) { lo = Math.min(lo, p[a]); hi = Math.max(hi, p[a]); n += p[3]; });
          var s = (hi - lo) * Math.sqrt(n);
          if (s > score) { score = s; best = j; axis = a; }
        }
      });
      if (best < 0) break;
      var box = boxes[best].sort(function (p, q) { return p[axis] - q[axis]; });
      var half = box.reduce(function (s, p) { return s + p[3]; }, 0) / 2, sum = 0, cut = 0;
      while (cut < box.length - 1 && sum < half) sum += box[cut++][3];
      boxes.splice(best, 1, box.slice(0, cut), box.slice(cut));
    }
    var palette = new Uint8Array(768), map = new Uint8Array(32768);
    boxes.forEach(function (b, j) {
      var r = 0, g = 0, bl = 0, n = 0;
      b.forEach(function (p) { r += p[0] * p[3]; g += p[1] * p[3]; bl += p[2] * p[3]; n += p[3]; map[p[4]] = j + 1; });
      palette[(j + 1) * 3] = r / n * 255 / 31; palette[(j + 1) * 3 + 1] = g / n * 255 / 31; palette[(j + 1) * 3 + 2] = bl / n * 255 / 31;
    });
    var out = [];
    function word(v) { out.push(v & 255, v >> 8); }
    "GIF89a".split("").forEach(function (ch) { out.push(ch.charCodeAt(0)); });
    word(w); word(h); out.push(0xf7, 0, 0);
    for (i = 0; i < 768; i++) out.push(palette[i]);
    out.push(0x21, 0xf9, 4, 1, 0, 0, 0, 0); // il colore 0 è trasparente
    out.push(0x2c); word(0); word(0); word(w); word(h); out.push(0, 8);
    var block = [], bits = 0, have = 0, size = 9, next = 258, dict = new Map();
    function emit(code) {
      bits |= code << have;
      have += size;
      while (have >= 8) {
        block.push(bits & 255);
        bits >>= 8;
        have -= 8;
        if (block.length === 255) { out.push(255); Array.prototype.push.apply(out, block); block = []; }
      }
    }
    function index(p) {
      var q = p * 4;
      return d[q + 3] < 128 ? 0 : map[(d[q] >> 3) << 10 | (d[q + 1] >> 3) << 5 | d[q + 2] >> 3];
    }
    emit(256);
    var prev = index(0);
    for (var p = 1; p < w * h; p++) {
      var k = index(p), id = prev * 256 + k, found = dict.get(id);
      if (found !== undefined) { prev = found; continue; }
      emit(prev);
      if (next < 4096) {
        dict.set(id, next);
        if (next === 1 << size && size < 12) size++;
        next++;
      } else {
        emit(256);
        dict.clear();
        size = 9;
        next = 258;
      }
      prev = k;
    }
    emit(prev);
    emit(257);
    if (have) block.push(bits & 255);
    if (block.length) { out.push(block.length); Array.prototype.push.apply(out, block); }
    out.push(0, 0x3b);
    return new Blob([new Uint8Array(out)], { type: "image/gif" });
  }

  function scaled(c, w, h) {
    var out = IE.canvas(w, h), g = out.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(c, 0, 0, out.width, out.height);
    return out;
  }
  function ico(c) { // icona con 16, 32, 48 e 256 px, ognuna un PNG; le immagini non quadrate restano intere
    var sizes = [16, 32, 48, 256];
    return Promise.all(sizes.map(function (s) {
      var sq = IE.canvas(s, s), k = s / Math.max(c.width, c.height);
      var small = scaled(c, c.width * k, c.height * k);
      sq.getContext("2d").drawImage(small, (s - small.width) / 2, (s - small.height) / 2);
      return IE.blobOf(sq).then(function (b) { return b.arrayBuffer(); });
    })).then(function (pngs) {
      var head = new ArrayBuffer(6 + 16 * sizes.length), v = new DataView(head), at = head.byteLength;
      v.setUint16(2, 1, true); v.setUint16(4, sizes.length, true);
      sizes.forEach(function (s, i) {
        var o = 6 + i * 16;
        v.setUint8(o, s % 256); v.setUint8(o + 1, s % 256);
        v.setUint16(o + 4, 1, true); v.setUint16(o + 6, 32, true);
        v.setUint32(o + 8, pngs[i].byteLength, true); v.setUint32(o + 12, at, true);
        at += pngs[i].byteLength;
      });
      return new Blob([head].concat(pngs), { type: "image/x-icon" });
    });
  }

  IE.FORMATS = { png: "png", jpeg: "jpg", webp: "webp", avif: "avif", gif: "gif", bmp: "bmp", tiff: "tif", ico: "ico" };
  IE.encode = function (src, format, quality, scale) {
    var c = scale === 1 ? src : scaled(src, src.width * scale, src.height * scale);
    if (format === "jpeg" || format === "bmp") { // senza trasparenza: sotto va il bianco
      var flat = IE.canvas(c.width, c.height), g = flat.getContext("2d");
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(c, 0, 0);
      c = flat;
    }
    try {
      if (format === "avif") return encodeAvif(c, quality);
      if (format === "bmp") return Promise.resolve(bmp(c));
      if (format === "tiff") return Promise.resolve(tiff(c));
      if (format === "gif") return Promise.resolve(gif(c));
      if (format === "ico") return ico(c);
    } catch (e) { return Promise.reject(e); }
    return IE.blobOf(c, "image/" + format, quality / 100).then(function (b) {
      if (b.type !== "image/" + format) throw new Error("unsupported"); // il browser ripiega sul PNG senza dirlo
      return b;
    });
  };

  var working = false;
  function save(canvas, name, format, quality, scale) {
    return IE.encode(canvas, format, quality, scale).then(function (blob) { download(blob, name + "." + IE.FORMATS[format]); });
  }
  IE.exportImage = function (format, quality, scale) {
    if (working) return;
    IE.textDone();
    IE.apply();
    working = true;
    IE.toast("ie.working");
    // un attimo perché la scritta si veda prima del lavoro pesante
    window.setTimeout(function () {
      save(IE.flat(), baseName(IE.name), format, quality, scale)
        .then(function () { IE.toast("ie.done"); })
        .catch(function () { IE.toast("ie.failed"); })
        .then(function () { working = false; });
    }, 60);
  };
  // più file insieme: ognuno si apre, si converte e si scarica, senza toccare il lavoro aperto
  IE.convertFiles = function (files, format, quality, scale) {
    if (working) return;
    working = true;
    var bad = 0;
    Array.prototype.reduce.call(files, function (chain, f) {
      return chain.then(function () {
        IE.toast("ie.working");
        return decode(f).then(function (c) { return save(c, baseName(f.name), format, quality, scale); }).catch(function () { bad++; });
      });
    }, Promise.resolve()).then(function () {
      working = false;
      IE.toast(bad ? "ie.failed" : "ie.done");
    });
  };
  IE.download = download;
})();
