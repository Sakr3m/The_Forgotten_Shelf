/* Un PDF con un'immagine JPEG per pagina, alla misura scelta (tavole dell'Impaginatore Manga, Mappe concettuali). */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  window.TFS_PDF = function (pages, dpi) {
    var text = new TextEncoder(), parts = [], length = 0, offsets = [];
    function push(x) {
      var bytes = typeof x === "string" ? text.encode(x) : x;
      parts.push(bytes);
      length += bytes.length;
    }
    function open(n) { offsets[n] = length; push(n + " 0 obj\n"); }
    push("%PDF-1.4\n");
    open(1); push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    var kids = pages.map(function (p, i) { return (3 + i * 3) + " 0 R"; }).join(" ");
    open(2); push("<< /Type /Pages /Count " + pages.length + " /Kids [" + kids + "] >>\nendobj\n");
    pages.forEach(function (p, i) {
      var n = 3 + i * 3, w = (p.w * 72 / dpi).toFixed(2), h = (p.h * 72 / dpi).toFixed(2);
      var draw = "q " + w + " 0 0 " + h + " 0 0 cm /Im Do Q";
      open(n); push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w + " " + h + "] /Resources << /XObject << /Im " + (n + 2) + " 0 R >> >> /Contents " + (n + 1) + " 0 R >>\nendobj\n");
      open(n + 1); push("<< /Length " + draw.length + " >>\nstream\n" + draw + "\nendstream\nendobj\n");
      open(n + 2); push("<< /Type /XObject /Subtype /Image /Width " + p.w + " /Height " + p.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + p.data.length + " >>\nstream\n");
      push(p.data);
      push("\nendstream\nendobj\n");
    });
    var count = 3 + pages.length * 3, start = length;
    push("xref\n0 " + count + "\n0000000000 65535 f \n");
    for (var i = 1; i < count; i++) push(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    push("trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF");
    return new Blob(parts, { type: "application/pdf" });
  };
})();
