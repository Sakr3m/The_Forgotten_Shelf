/* Impaginazione manga: un archivio ZIP senza compressione (i PNG sono già compressi). */
(function () {
  if (window.TFS_DEVICE.isMobile) return;

  var table = [];
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  function crc(data) {
    var c = 0xffffffff;
    for (var i = 0; i < data.length; i++) c = table[(c ^ data[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // campi in ordine: [byte, valore], little-endian
  function record(fields) {
    var size = fields.reduce(function (sum, f) { return sum + f[0]; }, 0);
    var view = new DataView(new ArrayBuffer(size)), at = 0;
    fields.forEach(function (f) {
      if (f[0] === 2) view.setUint16(at, f[1], true);
      else view.setUint32(at, f[1], true);
      at += f[0];
    });
    return new Uint8Array(view.buffer);
  }

  // files: [{ name (solo ASCII), data: Uint8Array }]
  window.TFS_ZIP = function (files) {
    var now = new Date(), offset = 0, parts = [], index = [];
    var time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
    var date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
    files.forEach(function (f) {
      var name = new TextEncoder().encode(f.name), sum = crc(f.data), size = f.data.length;
      var common = [[2, 20], [2, 0], [2, 0], [2, time], [2, date], [4, sum], [4, size], [4, size], [2, name.length], [2, 0]];
      var head = record([[4, 0x04034b50]].concat(common));
      parts.push(head, name, f.data);
      index.push(record([[4, 0x02014b50], [2, 20]].concat(common, [[2, 0], [2, 0], [2, 0], [4, 0], [4, offset]])), name);
      offset += head.length + name.length + size;
    });
    var length = index.reduce(function (sum, p) { return sum + p.length; }, 0);
    var end = record([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, length], [4, offset], [2, 0]]);
    return new Blob(parts.concat(index, [end]), { type: "application/zip" });
  };
})();
