/* Scorciatoie di Libri, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*) */
window.TFS_KEYS = {
  width: 700,
  height: 600,
  buttons: "#keys",
  yields: "#bk-ask[open]",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enter"],
      ["← | →", "keys.bkFlip"],
      ["{esc}", "keys.esc"],
      ["{esc}", "keys.bkClose"],
      ["{esc}", "keys.escQuiet"]
    ]],
    ["keys.gMouse", [
      ["{ctrl}+{drag}", "keys.bkMark"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ]]
};
