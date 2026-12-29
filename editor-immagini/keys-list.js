/* Scorciatoie dell'Editor di immagini, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.* e ie.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 650,
  buttons: "#keys, #ie-keys",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enterWrite"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{ctrl}+{shift}+Z", "keys.redo"],
      ["{ctrl}+A | {ctrl}+D", "ie.k.selection"],
      ["{ctrl}+T", "ie.tool.transform"],
      ["{ctrl}+J", "ie.m.duplicate"],
      ["{ctrl}+E", "ie.m.mergeDown"],
      ["{ctrl}+S", "ie.saveProject"],
      ["X | D", "ie.swapColors"]
    ]],
    ["keys.gMouse", [
      ["{wheel}", "ie.k.zoom"],
      ["{ctrl}+{drag}", "ie.k.pan"],
      ["{ctrl}+{wheel}", "ie.p.size"],
      ["{shift}+{wheel}", "ie.p.opacity"]
    ]]
  ], [
    ["ie.k.tools", [
      ["V", "ie.tool.move"],
      ["M", "ie.tool.rect"],
      ["L", "ie.tool.lasso"],
      ["W", "ie.tool.wand"],
      ["C", "ie.tool.crop"],
      ["T", "ie.tool.text"],
      ["B", "ie.tool.brush"],
      ["E", "ie.tool.eraser"],
      ["G", "ie.tool.gradient"],
      ["I", "ie.tool.picker"],
      ["S", "ie.tool.clone"],
      ["R | O", "ie.tool.retouch"],
      ["U", "ie.tool.shape"],
      ["H | Z", "ie.tool.hand"]
    ]]
  ]]
};
