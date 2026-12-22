/* Gli esempi della vetrina: 5 disposizioni di mappa mentale e 6 forme di mappa concettuale.
   Le parole stanno nelle lingue (cm.words, separate da |): qui ci sono solo i loro numeri. */
window.TFS_CM_EXAMPLES = (function () {
  // mentali: [tema, [ramo, sottorami...], ...]
  var TRIP = [0, [1, 2, 3], [4, 5], [6, 7, 8], [9]];
  var NOVEL = [10, [11, 12, 13], [14, 15], [16, 17, 18], [19]];
  var PLAN = [20, [21, 22], [23, 24, 25], [26], [27, 28]];
  function mind(layout, tree) { return { layout: layout, tree: tree }; }
  // concettuali: nodi [parola, x, y], frecce [da, a, parola]
  function net(nodes, edges) { return { nodes: nodes, edges: edges }; }
  return {
    mind: [
      mind("sides", TRIP), mind("right", NOVEL), mind("down", PLAN),
      mind("radial", TRIP), mind("list", NOVEL)
    ],
    concept: [
      // gerarchia
      net([[29, 0, 0], [30, -230, 150], [31, 230, 150], [32, -360, 310], [33, -100, 310], [34, 230, 310]],
        [[0, 1, 35], [0, 2, 35], [1, 3, 36], [1, 4, 36], [2, 5, 36]]),
      // ciclo
      net([[37, 0, -220], [38, 290, -60], [39, 190, 190], [40, -190, 190], [41, -290, -60]],
        [[0, 1, 42], [1, 2, 43], [2, 3, 44], [3, 4, 45], [4, 0, 46]]),
      // processo
      net([[47, -300, -110], [48, 0, -110], [49, 300, -110], [50, 300, 110], [51, 0, 110]],
        [[0, 1, 52], [1, 2, 53], [2, 3, 54], [3, 4, 52]]),
      // cause
      net([[56, -320, -150], [57, -320, 0], [58, -320, 150], [59, 40, 0], [60, 360, 0]],
        [[0, 3, 61], [1, 3, 61], [2, 3, 61], [3, 4, 61]]),
      // confronto
      net([[62, -340, 0], [63, 340, 0], [64, 0, -150], [65, 0, 150], [66, -340, 200], [67, 340, 200]],
        [[0, 2, 68], [1, 2, 68], [0, 3, 55], [1, 3, 55], [0, 4, 69], [1, 5, 69]]),
      // rete
      net([[70, -280, -140], [71, 40, -140], [72, 360, -20], [73, 40, 140], [74, 360, -240]],
        [[0, 1, 75], [1, 2, 76], [1, 3, 77], [0, 3, 78], [3, 2, 79], [4, 1, 80]])
    ]
  };
})();
