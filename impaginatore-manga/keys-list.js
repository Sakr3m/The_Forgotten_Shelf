/* Scorciatoie dell'Impaginatore Manga, per la finestra di js/keys.js (testi in js/i18n/, chiavi keys.* e mm.*) */
window.TFS_KEYS = {
  width: 1200,
  height: 750,
  buttons: "#keys, #im-keys",
  yields: "#im-ask:not([hidden]), #im-book:not([hidden]), #im-textbox:not([hidden])",
  cols: [[
    ["keys.gKeys", [
      ["{enter}", "keys.enter"],
      ["{esc}", "keys.escBench"],
      ["{ctrl}+Z", "keys.undo"],
      ["{shift}+Z", "keys.redo"],
      ["{ctrl}+C", "mm.copy"],
      ["{ctrl}+V", "mm.paste"],
      ["{del}", "keys.del"],
      ["{pgup} | {pgdn}", "keys.mmPages"],
      ["← | →", "keys.mmFlip"]
    ]],
    ["keys.gMouse", [
      ["{wheel}", "keys.mmZoom"],
      ["{space}+{drag}", "keys.mmPan"]
    ]],
    ["keys.gPlayer", [
      ["← | →", "keys.seek"],
      ["{home} | {end}", "keys.ends"]
    ]]
  ], [
    ["keys.mmTools", [
      ["V", "mm.movePanel"],
      ["N", "mm.drawPanel"],
      ["T", "mm.cut"],
      ["I", "mm.imageMode"],
      ["M", "mm.moveImage"],
      ["D", "mm.drawMode"],
      ["B", "mm.balloons"],
      ["H", "mm.hand"],
      ["0", "mm.zoomFit"],
      ["+", "mm.zoomIn"],
      ["−", "mm.zoomOut"]
    ]]
  ]]
};
