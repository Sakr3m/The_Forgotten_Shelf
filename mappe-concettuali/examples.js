/* Gli esempi della vetrina: 9 disposizioni di mappa mentale e 9 forme di mappa concettuale.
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
      mind("sides", TRIP), mind("right", NOVEL), mind("left", PLAN),
      mind("down", NOVEL), mind("up", PLAN), mind("radial", TRIP),
      mind("cross", PLAN), mind("timeline", NOVEL), mind("list", TRIP)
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
      // centro
      net([[55, 0, 0], [56, -300, -160], [57, 300, -160], [58, 300, 160], [59, -300, 160]],
        [[0, 1, 60], [0, 2, 60], [0, 3, 61], [0, 4, 62]]),
      // cause
      net([[63, -320, -150], [64, -320, 0], [65, -320, 150], [66, 40, 0], [67, 360, 0]],
        [[0, 3, 68], [1, 3, 68], [2, 3, 68], [3, 4, 68]]),
      // confronto
      net([[69, -340, 0], [70, 340, 0], [71, 0, -150], [72, 0, 150], [73, -340, 200], [74, 340, 200]],
        [[0, 2, 75], [1, 2, 75], [0, 3, 60], [1, 3, 60], [0, 4, 76], [1, 5, 76]]),
      // scelta
      net([[77, 0, -200], [78, -240, -20], [79, 240, -20], [80, 0, 170]],
        [[0, 1, 81], [0, 2, 82], [1, 3, 83], [2, 3, 83]]),
      // rete
      net([[84, -280, -140], [85, 40, -140], [86, 360, -20], [87, 40, 140], [88, 360, -240]],
        [[0, 1, 89], [1, 2, 90], [1, 3, 91], [0, 3, 92], [3, 2, 93], [4, 1, 94]]),
      // incrocio
      net([[95, 0, 0], [96, -320, -150], [97, -320, 150], [98, 320, -150], [99, 320, 150]],
        [[1, 0, 100], [2, 0, 101], [0, 3, 102], [4, 0, 103], [3, 4, 104]])
    ]
  };
})();
