/* "Altre sezioni" (solo home): il pallino col lucchetto chiede la password e mette, al posto dei pulsanti del menu, le sezioni nascoste (accese) e le pagine in arrivo (barrate).
   Non si salva niente: la password si chiede ogni volta (anche ripremendo il pulsante dopo averle richiuse, o tornando sulla home).
   È un lucchetto da cantiere, non una protezione vera: il codice di un sito statico è leggibile da chiunque. Aspetto in css/others.css. */

(function () {
  var PASS = "1324"; // la stessa di Mathemory e della modalità creatore di Ni'Arh
  var FADE = 250;

  var button = document.getElementById("others-button");
  var list = document.getElementById("others");
  if (!button || !list) return;

  var box = document.createElement("div");
  box.className = "pass";
  box.hidden = true;
  box.innerHTML =
    '<form class="pass__box" role="dialog" aria-modal="true" aria-labelledby="pass-title">' +
    '<h2 class="pass__title" id="pass-title" data-i18n="ma.gateTitle"></h2>' +
    '<input class="pass__input" type="password" autocomplete="off" aria-labelledby="pass-title">' +
    '<p class="pass__wrong" role="alert"></p>' +
    '<button class="pass__enter" type="submit" data-i18n="ma.gateEnter"></button>' +
    "</form>";
  document.body.appendChild(box);

  var input = box.querySelector("input");
  var wrong = box.querySelector(".pass__wrong");
  var boxTimer = 0;
  var onPass = null; // cosa fare con la password giusta
  var opener = button; // dove torna il fuoco se si annulla
  var listTimer = 0;

  function show(el) {
    el.hidden = false;
    void el.offsetWidth; // così la dissolvenza in entrata parte davvero
    el.classList.add("is-on");
  }

  function hide(el) {
    el.classList.remove("is-on");
    return window.setTimeout(function () { el.hidden = true; }, FADE);
  }

  function close(backToButton) {
    if (box.hidden) return;
    boxTimer = hide(box);
    // chi annulla torna sul pulsante; dopo la password giusta no, se no resterebbe cerchiato
    if (backToButton) opener.focus({ preventScroll: true });
    else if (document.activeElement) document.activeElement.blur();
  }

  function open(from, then) {
    opener = from;
    onPass = then;
    window.clearTimeout(boxTimer);
    // testi nella lingua scelta in questo momento
    Array.prototype.forEach.call(box.querySelectorAll("[data-i18n]"), function (el) {
      el.textContent = window.TFS_T(el.getAttribute("data-i18n"));
    });
    wrong.textContent = "";
    input.value = "";
    show(box);
    input.focus({ preventScroll: true });
  }

  var main = document.getElementById("menu-main");
  var menu = document.getElementById("menu");

  // una fila di pulsanti si dissolve, poi compare l'altra al suo posto
  function swap(from, to) {
    window.clearTimeout(listTimer);
    from.classList.remove("is-on");
    from.classList.add("is-off");
    listTimer = window.setTimeout(function () {
      from.hidden = true;
      to.classList.remove("is-off");
      show(to);
    }, FADE);
  }

  // nella versione con l'intro animata (scaffaliera, menu nascosto) per ora il lucchetto non fa niente
  button.addEventListener("click", function () {
    if (menu.hidden) return;
    if (button.getAttribute("aria-expanded") === "true") {
      button.setAttribute("aria-expanded", "false");
      swap(list, main);
    } else {
      open(button, showList);
    }
  });

  box.querySelector("form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (input.value.trim() !== PASS) {
      wrong.textContent = window.TFS_T("ma.gateWrong");
      input.value = "";
      input.focus();
      return;
    }
    input.value = "";
    close(false);
    onPass();
  });

  function showList() {
    button.setAttribute("aria-expanded", "true");
    swap(main, list);
  }

  window.TFS_ASK_PASS = open; // la usa anche il pallino dell'esperienza (js/intro-mode.js)

  // si chiude anche con Esc o con un clic sul fondo scuro
  box.addEventListener("click", function (e) { if (e.target === box) close(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(true); });

  // tornando indietro dalla cronologia del browser le sezioni sono di nuovo chiuse
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    box.hidden = true;
    list.hidden = true;
    box.classList.remove("is-on");
    list.classList.remove("is-on");
    main.hidden = false;
    main.classList.remove("is-off");
    button.setAttribute("aria-expanded", "false");
  });
})();
