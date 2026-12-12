/* Pallino Coffee: porta alla pagina Coffee quando il link è impostato in config.js */

(function () {
  var link = document.getElementById("coffee");
  var url = window.TFS_CONFIG.links.coffee;

  if (url) {
    link.href = url;
  } else {
    // link non ancora impostato: nessuna azione
    link.addEventListener("click", function (e) {
      e.preventDefault();
    });
  }
})();
