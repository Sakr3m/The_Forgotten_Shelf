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
  // verticale (telefono o tablet) = versione verticale; orizzontale da 1000x600 = versione PC; orizzontale più piccolo
  // = "gira il dispositivo".
  var isPhone = false;
  var isRotate = false;
  var isTablet = false; // tablet in orizzontale: versione PC, ma si tocca
  if (isMobile && window.TFS_PHONE) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    if (h >= w) isPhone = true; // nome storico: è la versione verticale
    else if (w >= 1000 && h >= 600) { isMobile = false; isTablet = true; }
    else isRotate = true;
    // Girando il dispositivo si ricarica la versione giusta. Il telefono già caricato no: in orizzontale mostra
    // solo l'invito a girarlo (css/phone.css) e tornando dritto si è dov'eri.
    if (!isPhone || w >= 600) {
      var portrait = h >= w;
      window.addEventListener("resize", function () {
        // la tastiera che si apre cambia solo l'altezza: si ricarica solo girando lo schermo (cambia anche la larghezza)
        if (window.innerWidth !== w && (window.innerHeight >= window.innerWidth) !== portrait) window.location.reload();
      });
    }
  }

  // Il CSS usa queste classi per la schermata di errore e per la versione telefono
  if (isMobile) document.documentElement.classList.add("is-mobile");
  if (isPhone) document.documentElement.classList.add("is-phone");
  if (isRotate) document.documentElement.classList.add("is-rotate");

  // La parte di finestra che il sito occupa: tutta, tranne nelle finestre molto larghe e basse, dove sta al centro
  // (css/base.css). Chi mette qualcosa in un punto letto dallo schermo toglie x e resta dentro w.
  function box() {
    var W = window.innerWidth, wide = window.matchMedia && window.matchMedia("(min-aspect-ratio: 192/91)").matches;
    var w = wide && !document.body.classList.contains("ks-window") ? window.innerHeight * 192 / 91 : W;
    return { x: (W - w) / 2, w: w };
  }

  return {
    box: box,
    isMobile: isMobile,
    isPhone: isPhone,
    isRotate: isRotate,
    isTablet: isTablet
  };
})();
