/* Scorciatoie di Schemi, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.*, cm.*, mg.*, mm.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 850,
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
    ["keys.gMouse", [
      ["{wheel}", "keys.cmZoom"],
      ["+ | −", "keys.cmZoom"],
      ["{ctrl}+{drag}", "keys.cmPan"],
      ["{shift}+{click}", "keys.cmMulti"],
      ["{ctrl}+{wheel}", "mg.size"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ]]
};
