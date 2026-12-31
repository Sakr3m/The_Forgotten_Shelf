/* Turista per caso: i disegni dei luoghi, fatti a mano in SVG con i colori del sito (le foto, quando ci saranno, li sostituiscono). */

(function () {
var A={
piramide:'<path d="M10 108L88 15l78 93zM88 15l20 93M5 108h165"/>',
torre:'<path d="M55 108c22-30 26-60 30-100h6c4 40 8 70 30 100M70 80h36M78 52h20M72 108c8-18 24-18 32 0M88 8V2"/>',
statua:'<path d="M70 108V88h36v20M60 108h56M78 88l5-45h10l5 45M93 46l14-24M104 22h8M108 22v-8"/><circle cx="88" cy="34" r="8"/><path d="M82 27l-6-10M88 25V13M94 27l5-10"/>',
colosseo:'<path d="M20 108V45c25-18 55-26 90-26v18l20 3v14l25 6v48"/><path d="M20 62c40-16 90-14 135 4M20 84c40-10 90-8 135 4M10 108h155"/>'+[30,48,66,84,102,120,138].map(function(x){return '<path d="M'+x+' 108V97a5 6 0 0 1 10 0v11M'+x+' 80v-9a5 6 0 0 1 10 0v9"/>'}).join(''),
pisa:'<g transform="rotate(7 88 108)"><path d="M70 108V30h36v78M74 30V16h28v14M88 16V8"/>'+[30,44,58,72,86].map(function(y){return '<path d="M65 '+y+'h46"/><path d="M75 '+(y+12)+'v-7a3 4 0 0 1 6 0v7M85 '+(y+12)+'v-7a3 4 0 0 1 6 0v7M95 '+(y+12)+'v-7a3 4 0 0 1 6 0v7"/>'}).join('')+'</g><path d="M20 108h140"/>',
marmore:'<path d="M5 25h50l8 20 20 3 6 25 25 4 6 25M170 20h-48l-6 22"/><path d="M66 30c4 30 0 45-4 75M78 32c5 25 6 40 3 73M92 58c2 20 4 30 2 47M106 80l2 25"/><path d="M40 108c10-8 20 4 30-4s20 6 32-2 22 6 34 0"/>',
chiesa:'<path d="M25 108V62l25-12V40l38-30 38 30v10l25 12v46M15 108h145M88 10V2M80 6h16"/><path d="M75 108V84a13 16 0 0 1 26 0v24"/><circle cx="88" cy="48" r="11"/><path d="M38 90V75a6 7 0 0 1 12 0v15M126 90V75a6 7 0 0 1 12 0v15M25 62l8-16 8 16M135 62l8-16 8 16"/>',
museo:'<path d="M15 45L88 10l73 35zM20 52h136M25 100h126M15 108h146"/>'+[35,55,75,101,121,141].map(function(x){return '<path d="M'+x+' 100V52"/>'}).join(''),
rovine:'<path d="M10 108h155M30 108V45M45 108V45M25 45h25M25 38h25M75 108V60M90 108V66M70 60l25 6M120 108V30M135 108V30M115 30h25M115 22h25"/><path d="M95 108l12-10 12 4 5 6"/>',
natura:'<path d="M5 100l45-65 22 30 25-50 35 55 15-18 23 48M40 50l10 8 10-8M87 35l10 10 12-8M5 108h165"/>',
castello:'<path d="M20 108V40h25v68M130 108V40h25v68M45 55h85v53M20 40V30h7v6h11v-6h7v10M130 40V30h7v6h11v-6h7v10M75 108V85a13 14 0 0 1 26 0v23"/><path d="M45 55V47h12v8h15v-8h12v8h15v-8h12v8h19M10 108h155"/>',
fontana:'<path d="M20 108h136M30 108l-8-18h132l-8 18M70 90V62M106 90V62M55 62h66M88 62V30M70 30h36"/><path d="M88 30c-6-22-26-22-30 0M88 30c6-22 26-22 30 0M55 62c-12 4-16 14-17 26M121 62c12 4 16 14 17 26"/>',
palazzo:'<path d="M15 108V35h146v73M10 35h156M18 27h140M10 108h156M15 70h146"/>'+[30,56,82,108,134].map(function(x){return '<path d="M'+x+' 62V48a6 6 0 0 1 12 0v14zM'+x+' 108V88a6 6 0 0 1 12 0v20"/>'}).join(''),
ponte:'<path d="M5 60h165M5 48h165M20 60v48M156 60v48"/><path d="M20 105c5-45 45-45 46 0M66 105c5-45 40-45 44 0M110 105c5-45 40-45 46 0M5 112c15-8 25 8 42 0s27 8 42 0 27 8 42 0 27 8 39 0"/>',
torrione:'<path d="M65 108V35h46v73M60 35V18h10v8h11v-8h14v8h11v-8h10v17zM50 108h76M80 108V92a8 9 0 0 1 16 0v16"/><path d="M82 68V55a6 6 0 0 1 12 0v13z"/>',
lago:'<path d="M5 62l40-44 26 30 22-24 40 38 16-14 21 14M10 70h156"/><path d="M25 82h50M95 82h55M45 94h70M20 106h40M100 106h55"/>',
grotta:'<path d="M5 108V55C25 5 150 5 170 55v53M5 108h165"/><path d="M45 26l6 28 6-32M75 17l6 40 6-40M108 20l6 26 6-22M55 108l8-24 8 24M110 108l6-16 6 16"/>',
vulcano:'<path d="M10 108l55-70 12 8 11-8 12 8 11-8 55 70zM65 38l12 30 8-14 9 20 17-36"/><path d="M80 28c-8-10 4-14 0-22M98 28c10-8-2-14 8-22"/>',
borgo:'<path d="M5 108h165M15 108V70l20-18 20 18v38M55 108V55l18-20 18 20v53M91 108V75l22-20 22 20v33M135 108V62l12-12 12 12v46M30 90h10v18M68 70h10v10H68zM110 108V92h8v16"/>'};
window.TFS_DISEGNO = function (k) { return '<svg class="tp-art" viewBox="0 0 175 110" aria-hidden="true">' + A[k] + '</svg>'; };
})();
