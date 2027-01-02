/* Scorciatoie di Schemi, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*, cm.*, mm.*); stessa divisione dell'Impaginatore */
window.TFS_KEYS = {
  width: 1200,
  height: 850,
  buttons: "#keys, #cm-keys",
  yields: "#cm-ask:not([hidden])",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enterWrite"],
      ["{shift}+{enter}", "keys.cmNewline"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{shift}+Z", "keys.redo"],
      ["{ctrl}+C", "mm.copy"],
      ["{ctrl}+X", "keys.cmCut"],
      ["{ctrl}+V", "mm.paste"],
      ["{ctrl}+A", "keys.cmAll"],
      ["{ctrl}+F", "cm.find"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ], [
    ["keys.gMouse", [
      ["{wheel}", "keys.cmZoom"],
      ["+ | −", "keys.cmZoomKeys"],
      ["{drag}", "keys.cmPan"],
      ["{shift}+{drag}", "keys.cmBox"],
      ["{ctrl}+{wheel}", "keys.cmTextSize"]
    ]],
    ["keys.gSelect", [
      ["{shift}+{click}", "keys.add"],
      ["← ↑ ↓ →", "keys.cmMoveHold"],
      ["{shift}+← ↑ ↓ →", "keys.moveFast"],
      ["{del} | Backspace", "keys.del"],
      ["+ | −", "keys.cmTextSize"],
      ["{ctrl}+D", "keys.dup"],
      ["{ctrl}+G", "cm.make"],
      ["{ctrl}+{shift}+G", "cm.ungroup"],
      ["{ctrl}+B", "cm.bold"],
      ["{ctrl}+I", "cm.italic"],
      ["{ctrl}+H", "keys.cmPlain"],
      ["Tab", "keys.cmChild"],
      ["{enter}", "cm.rename"]
    ]]
  ]]
};
