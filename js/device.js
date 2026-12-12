/* Rilevamento dispositivo: il sito per ora è solo desktop. */

window.TFS_DEVICE = (function () {
  var ua = navigator.userAgent || "";
  var mobileUA = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);

  // iPadOS si presenta come Mac ma ha il touch
  var iPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;

  // Dispositivo solo touch (nessun mouse/hover)
  var touchOnly =
    window.matchMedia &&
    window.matchMedia("(hover: none) and (pointer: coarse)").matches;

  return {
    isMobile: mobileUA || iPadOS || touchOnly
  };
})();
