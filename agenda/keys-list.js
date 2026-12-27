/* Scorciatoie dell'Agenda, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*; aspetto per ogni Stile in keys-skin.css) */
window.TFS_KEYS = {
  width: 850,
  height: 650,
  frame: 20, // nella finestrella staccata: spazio per i fregi che sporgono dal bordo
  css: ["agenda/keys-skin.css", "keys-skin.css"],
  yields: "#ag-ask:not([hidden]), .ag__win:not([hidden])", // aperte queste, Esc chiude prima loro
  buttons: "#keys",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enter"],
      ["{enter}", "keys.agAdd"],
      ["{enter}", "keys.agConfirm"],
      ["{enter}", "keys.agTime"],
      ["{esc}", "keys.agUndo"],
      ["{esc}", "keys.agClose"],
      ["{esc}", "keys.agShrink"],
      ["{ctrl}", "keys.agZoom"],
      ["↓ | ↑", "keys.agClock"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ]]
};
