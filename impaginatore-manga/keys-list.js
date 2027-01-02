/* Scorciatoie dell'Impaginatore Manga, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.* e mm.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 750,
  buttons: "#keys, #im-keys",
  yields: "#im-ask:not([hidden]), #im-book:not([hidden]), #im-textbox:not([hidden]), #im-words:not([hidden])",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enter"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{shift}+Z", "keys.redo"],
      ["{ctrl}+C", "mm.copy"],
      ["{ctrl}+V", "mm.paste"],
      ["{del} | Backspace", "keys.del"],
      ["{pgup} | {pgdn}", "keys.mmPages"],
      ["← | →", "keys.mmFlip"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ], [
    ["keys.gMouse", [
      ["{wheel}", "keys.mmZoom"],
      ["+ | −", "keys.mmZoomKeys"],
      ["{ctrl}+{drag}", "keys.mmPan"],
      ["{ctrl}+{wheel}", "keys.mmBar1"],
      ["{shift}+{wheel}", "mm.border"]
    ]],
    ["keys.gSelect", [
      ["← ↑ ↓ →", "keys.move"],
      ["{shift}+← ↑ ↓ →", "keys.moveFast"],
      ["+ | −", "keys.bigger"],
      ["{ctrl}+R", "keys.turn"],
      ["{shift}+R", "keys.turnBack"],
      ["{ctrl}+S", "keys.mmMirror"],
      ["{shift}+S", "mm.mirrorPage"],
      ["{ctrl}+D", "keys.dup"]
    ]]
  ]]
};
