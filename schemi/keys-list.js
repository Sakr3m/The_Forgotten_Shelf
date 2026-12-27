/* Scorciatoie di Schemi, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*, cm.*, mg.*, mm.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 920,
  buttons: "#keys, #cm-keys",
  yields: "#cm-ask:not([hidden])",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enter"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{shift}+Z", "keys.redo"],
      ["{ctrl}+C", "mm.copy"],
      ["{ctrl}+X", "keys.cmCut"],
      ["{ctrl}+V", "mm.paste"],
      ["{ctrl}+D", "cm.dup"],
      ["{ctrl}+A", "keys.cmAll"],
      ["{del}", "keys.del"],
      ["{ctrl}+G", "cm.make"],
      ["{ctrl}+{shift}+G", "cm.ungroup"],
      ["{ctrl}+B", "cm.bold"],
      ["{ctrl}+I", "cm.italic"],
      ["{ctrl}+F", "cm.find"],
      ["Tab", "keys.cmChild"],
      ["{enter} | F2", "cm.rename"],
      ["← | → | ↑ | ↓", "keys.cmArrows"]
    ]]
  ], [
    ["keys.mmTools", [
      ["V", "cm.select"],
      ["H", "mg.move"],
      ["N", "cm.shapes"],
      ["L", "cm.lines"],
      ["R", "cm.branch"],
      ["0", "cm.center"],
      ["+", "cm.zoomIn"],
      ["−", "cm.zoomOut"]
    ]],
    ["keys.gMouse", [
      ["{wheel}", "keys.cmZoom"],
      ["{space}+{drag}", "keys.cmPan"],
      ["{shift}+{click}", "keys.cmMulti"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ]]
};
