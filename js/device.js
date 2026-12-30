/* Rilevamento dispositivo: il sito è per PC; la versione telefono arriva una pagina alla volta. */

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

  // Pagine che hanno già la versione telefono (window.TFS_PHONE nel loro HTML). La scelta dipende dallo spazio:
  // verticale sotto i 600 px = telefono; orizzontale da 1000x600 = versione PC; orizzontale più piccolo = "gira il
  // dispositivo". I tablet in verticale non hanno ancora la loro versione.
  var isPhone = false;
  var isRotate = false;
  var isTablet = false; // tablet in orizzontale: versione PC, ma si tocca
  if (isMobile && window.TFS_PHONE) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    if (h >= w) isPhone = w < 600;
    else if (w >= 1000 && h >= 600) { isMobile = false; isTablet = true; }
    else isRotate = true;
    // Girando il dispositivo si ricarica la versione giusta. Il telefono già caricato no: in orizzontale mostra
    // solo l'invito a girarlo (racconti-brevi/phone.css) e tornando dritto si è dov'eri.
    if (!isPhone) {
      var portrait = h >= w;
      window.addEventListener("resize", function () {
        if ((window.innerHeight >= window.innerWidth) !== portrait) window.location.reload();
      });
    }
  }

  // Il CSS usa queste classi per la schermata di errore e per la versione telefono
  if (isMobile) document.documentElement.classList.add("is-mobile");
  if (isPhone) document.documentElement.classList.add("is-phone");
  if (isRotate) document.documentElement.classList.add("is-rotate");

  return {
    isMobile: isMobile,
    isPhone: isPhone,
    isRotate: isRotate,
    isTablet: isTablet
  };
})();
