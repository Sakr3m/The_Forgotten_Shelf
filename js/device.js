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

  // Cosa sa fare la pagina (una riga nel suo <head>):
  //   TFS_PHONE   versione verticale, e quella PC sui tablet in orizzontale (e sugli schermi da 1000x600)
  //   TFS_TABLET  solo la versione PC sui tablet in orizzontale
  //   TFS_DESKTOP solo computer
  //   niente      in verticale si chiede di girare; in orizzontale resta la pagina com'è
  // La scelta dipende dallo spazio: verticale = versione verticale; orizzontale da 1000x600 = versione PC.
  var isPhone = false;
  var isRotate = false;
  var isTablet = false; // tablet in orizzontale: versione PC, ma si tocca
  var ask = ""; // il testo a schermo pieno (css/rotate.css), se serve
  var show = ""; // quando si vede: sempre (is-blocked), girando in orizzontale (is-phone), stando in verticale
  if (isMobile) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    var portrait = h >= w;
    var roomy = !portrait && w >= 1000 && h >= 600;
    var reload = false;
    if (window.TFS_PHONE) {
      if (portrait) { isPhone = true; ask = "rot.v"; } // nome storico: è la versione verticale
      else if (roomy) { isMobile = false; isTablet = true; }
      else { isRotate = true; ask = "rot.v"; show = "is-blocked"; }
      // Girando il dispositivo si ricarica la versione giusta. Il telefono già caricato no: in orizzontale mostra
      // solo l'invito a girarlo e tornando dritto si è dov'eri.
      reload = !isPhone || w >= 600;
    } else if (window.TFS_DESKTOP || (window.TFS_TABLET && smallScreen)) {
      ask = "rot.no"; show = "is-blocked";
    } else if (window.TFS_TABLET && roomy) {
      // girato in verticale non si ricarica (si perderebbe il lavoro): compare l'invito, e tornando si è dov'eri
      isMobile = false; isTablet = true; ask = "rot.h"; show = "is-upright";
    } else if (window.TFS_TABLET || portrait) {
      ask = "rot.h"; show = portrait ? "is-upright" : "is-blocked"; reload = true;
    }
    if (reload) {
      window.addEventListener("resize", function () {
        // la tastiera che si apre cambia solo l'altezza: si ricarica solo girando lo schermo (cambia anche la larghezza)
        if (window.innerWidth !== w && (window.innerHeight >= window.innerWidth) !== portrait) window.location.reload();
      });
    }
  }

  // Il CSS usa queste classi per il testo a schermo pieno e per la versione telefono
  if (isMobile) document.documentElement.classList.add("is-mobile");
  if (isPhone) document.documentElement.classList.add("is-phone");
  if (isRotate) document.documentElement.classList.add("is-rotate");
  if (show) document.documentElement.classList.add(show);
  // un testo tradotto: i testi sono già stati messi (js/lang.js) quando si arriva qui, quindi si scrive subito
  function say(el, key, english) {
    el.setAttribute("data-i18n", key);
    el.textContent = (window.TFS_T && window.TFS_T(key)) || english;
  }

  // sul tablet in orizzontale (versione PC) si entra toccando
  if (isTablet) {
    var hints = document.querySelectorAll(".home__hint");
    for (var i = 0; i < hints.length; i++) say(hints[i], "rb.tap", "Tap to enter");
  }
  if (ask) {
    var english = { "rot.v": "Turn your device upright", "rot.h": "Turn your device sideways", "rot.no": "Not available on this device" };
    var cover = document.createElement("div");
    cover.id = "tfs-rotate";
    var line = document.createElement("p");
    say(line, ask, english[ask]);
    cover.appendChild(line);
    document.body.appendChild(cover);
  }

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
