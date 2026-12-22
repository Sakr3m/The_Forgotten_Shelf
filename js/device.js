/* Rilevamento dispositivo: il sito per ora è solo desktop. */

window.TFS_DEVICE = (function () {
  var ua = navigator.userAgent || "";
  var mobileUA = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);

  // iPadOS si presenta come Mac ma ha il touch
  var iPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;

  // Il pennino non basta a fare un computer: certi telefoni (e tablet) lo hanno e, con "sito desktop" attivo,
  // si presentano come un PC con un puntatore preciso. Si riconoscono dallo schermo piccolo o dal processore.
  // Un PC Windows resta un computer anche con schermo touch, pennino o tavoletta grafica.
  var windows = /Windows/i.test(ua);
  var touch = navigator.maxTouchPoints > 0;
  var smallScreen = !!window.screen && Math.min(window.screen.width, window.screen.height) < 600;
  var armAndroid = /Linux/i.test(ua) && navigator.maxTouchPoints > 1 && /arm|aarch64/i.test(navigator.platform || "");
  var phoneAsDesktop = !windows && ((touch && smallScreen) || armAndroid);

  // Dispositivo solo touch (nessun mouse/hover)
  var touchOnly =
    !windows &&
    window.matchMedia &&
    window.matchMedia("(hover: none) and (pointer: coarse)").matches;

  var isMobile = mobileUA || iPadOS || phoneAsDesktop || touchOnly;

  // Il CSS usa questa classe per nascondere tutto ciò che non serve nella schermata di errore
  if (isMobile) document.documentElement.classList.add("is-mobile");

  return {
    isMobile: isMobile
  };
})();
