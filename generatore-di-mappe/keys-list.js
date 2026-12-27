/* Scorciatoie del Generatore di mappe, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 650,
  buttons: "#keys, #mg-keys",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enterWrite"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{shift}+Z", "keys.redo"]
    ]],
    ["keys.gMouse", [
      ["{wheel}", "keys.zoom"],
      ["{ctrl}+{drag}", "keys.pan"],
      ["{ctrl}+{wheel}", "keys.barSize"],
      ["{shift}+{wheel}", "keys.barSecond"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ], [
    ["keys.gSelect", [
      ["{shift}+{click}", "keys.add"],
      ["← ↑ ↓ →", "keys.move"],
      ["{shift}+← ↑ ↓ →", "keys.moveFast"],
      ["{del} | Backspace", "keys.del"],
      ["+ | −", "keys.bigger"],
      ["{ctrl}+R", "keys.turn"],
      ["{shift}+R", "keys.turnBack"],
      ["{ctrl}+S", "keys.mirror"],
      ["{ctrl}+D", "keys.dup"]
    ]]
  ]]
};
