#!/usr/bin/env node
/* Pagine per i motori di ricerca. Si lancia dalla radice del sito: node tools/build-seo.js
   Genera: una pagina per ogni racconto e per ogni capitolo di libro (inglese alla radice, le altre lingue in una
   sottocartella), sitemap.xml e i reindirizzamenti dai vecchi indirizzi.
   Le pagine sono copie di racconti-brevi/index.html e libri/index.html: vanno rigenerate quando cambiano quelle,
   i testi, i titoli o le versioni ?v=. Le cartelle generate non si modificano a mano. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = "https://sakr3m.github.io/The_Forgotten_Shelf/";
const read = f => fs.readFileSync(f, "utf8");
const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Testi tradotti, letti dagli stessi file del sito
const window = { TFS_I18N: { strings: {} } };
const ctx = vm.createContext({ window });
fs.readdirSync("js/i18n").forEach(f => vm.runInContext(read("js/i18n/" + f), ctx));
const STR = window.TFS_I18N.strings;
const FALLBACK = { "en-GB": "en-US", "es-419": "es" };
const LANGS = Object.keys(STR).sort();
const DEFAULT = "en-US";
function t(lang, key) {
  const v = STR[lang][key] !== undefined ? STR[lang][key] : STR[FALLBACK[lang] || DEFAULT][key];
  if (v === undefined) throw new Error("Manca " + key + " (" + lang + ")");
  return v;
}
// Google non accetta "es-419": Spagna = es-ES, America Latina = es (tutti gli altri spagnoli)
const HREFLANG = { "en-US": "en", es: "es-ES", "es-419": "es" };
const hreflang = l => HREFLANG[l] || l;

function paragraphs(file, lang) {
  const data = JSON.parse(read(file));
  const code = data.testi[lang] ? lang : (data.testi[FALLBACK[lang]] ? FALLBACK[lang] : data.lingua);
  return { code, list: data.testi[code] };
}
const body = (list, dateClass) => list.map(x => {
  if (x === "---") return "<hr>";
  if (x.startsWith("## ")) return '<p class="' + dateClass + '">' + esc(x.slice(3)) + "</p>";
  return "<p>" + esc(x) + "</p>";
}).join("\n");
function excerpt(list) {
  const s = list.filter(x => x !== "---" && !x.startsWith("## ")).join(" ");
  if (s.length <= 155) return s;
  const cut = s.slice(0, 154), sp = cut.lastIndexOf(" ");
  return (sp > 100 ? cut.slice(0, sp) : cut) + "\u2026";
}
function replaceOne(html, from, to) {
  if (!html.includes(from)) throw new Error("Nel modello non c'è più: " + from);
  return html.replace(from, () => to);
}

const urls = [];
function buildWork(work) {
  const template = read(work.folder + "/index.html");
  const url = l => SITE + work.folder + "/" + work.slug + "/" + (l === DEFAULT ? "" : l + "/");
  const alternates = LANGS.map(l => '  <link rel="alternate" hreflang="' + hreflang(l) + '" href="' + url(l) + '">')
    .concat('  <link rel="alternate" hreflang="x-default" href="' + url(DEFAULT) + '">').join("\n");
  LANGS.forEach(lang => {
    const depth = work.slug.split("/").length + (lang === DEFAULT ? 0 : 1);
    const dir = "../".repeat(depth); // dalla pagina generata alla cartella della sezione
    const text = paragraphs(work.folder + "/" + work.file, lang);
    const title = work.title(lang);
    const desc = work.desc(lang, text.list);
    // i percorsi relativi del modello partono dalla cartella della sezione
    let html = template.replace(/(\s(?:href|src)=")(?!https?:|#|\/|data:|mailto:)([^"]*)"/g, (m, a, p) => a + dir + p + '"');
    html = replaceOne(html, '<html lang="en-US">', '<html lang="' + lang + '">');
    html = html.replace(/\s*<meta name="description"[^>]*>/, "").replace(/\s*<link rel="canonical"[^>]*>/, "");
    html = html.replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + " | The Forgotten Shelf</title>\n" +
      '  <meta name="description" content="' + esc(desc) + '">\n' +
      '  <link rel="canonical" href="' + url(lang) + '">\n' + alternates + "\n" +
      '  <meta property="og:title" content="' + esc(title) + '">\n' +
      '  <meta property="og:description" content="' + esc(desc) + '">\n' +
      '  <meta property="og:url" content="' + url(lang) + '">');
    const info = { id: work.id, chapter: work.chapter, titleKey: work.titleKey, subKey: work.subKey, lang: lang === DEFAULT ? null : lang };
    html = replaceOne(html, 'window.TFS_BASE = "../";',
      'window.TFS_BASE = "' + "../".repeat(depth + 1) + '";\n    window.TFS_DIR = "' + dir + '";\n    window.TFS_WORK = ' + JSON.stringify(info) + ";");
    html = work.fill(html, title, text);
    write(work.folder + "/" + work.slug + "/" + (lang === DEFAULT ? "" : lang + "/") + "index.html", html);
    urls.push(url(lang));
  });
}

/* ---------- racconti ---------- */
const stories = JSON.parse(read("racconti-brevi/racconti.json")).racconti.filter(s => s.testo);
stories.forEach(s => {
  s.slug = path.basename(s.testo, ".json");
  buildWork({
    folder: "racconti-brevi", slug: s.slug, file: s.testo, id: s.id, titleKey: "rb.story." + s.id,
    title: l => t(l, "rb.story." + s.id),
    desc: (l, list) => STR[l]["rb.desc." + s.id] || STR[FALLBACK[l]] && STR[FALLBACK[l]]["rb.desc." + s.id] || excerpt(list),
    fill(html, title, text) {
      html = html.replace(/(<[^>]*\bid="rb-rtitle"[^>]*>)[^<]*(<)/, (m, a, b) => a + esc(title) + b);
      return html.replace(/(<([a-z0-9]+)[^>]*\bid="rb-rbody"[^>]*>)(<\/\2>)/, (m, a, tag, z) => a + "\n" + body(text.list, "rb__date") + "\n" + z);
    }
  });
});

/* ---------- libri ---------- */
const BOOKS = [{ key: "menu.keeper", slug: "il-custode-del-vuoto", file: n => "testi/custode-del-vuoto-" + n + ".json", chapters: [1, 2, 3] }];
BOOKS.forEach(b => b.chapters.forEach(n => {
  buildWork({
    folder: "libri", slug: b.slug + "/capitolo-" + n, file: b.file(n), id: b.key, chapter: "bk.ch" + n, titleKey: b.key, subKey: "bk.ch" + n,
    title: l => t(l, b.key) + " - " + t(l, "bk.ch" + n),
    desc: (l, list) => excerpt(list),
    // il libro si apre chiuso: il testo sta anche nella pagina, solo per motori di ricerca e lettori di schermo
    fill: (html, title, text) => replaceOne(html, "  </main>",
      '    <article class="seo-text">\n<h2>' + esc(title) + "</h2>\n" + body(text.list, "seo-date") + "\n    </article>\n  </main>")
  });
}));

/* ---------- vecchi indirizzi del sito precedente ---------- */
const OLD = {
  "cinere": "racconti-brevi/cinere", "diario-nuovo-assunto": "racconti-brevi/diario-di-un-nuovo-assunto",
  "il-posto-preferito": "racconti-brevi/il-posto-preferito", "il-testimone": "racconti-brevi/il-testimone",
  "l-ora-sbagliata": "racconti-brevi/l-ora-sbagliata", "l-ora-sbagliata-2": "racconti-brevi/l-ora-sbagliata-v2",
  "lo-specchio-cieco": "racconti-brevi/lo-specchio-cieco", "parole-senza-fiato": "racconti-brevi/parole-senza-fiato",
  "il-custode-del-vuoto-1": "libri/il-custode-del-vuoto/capitolo-1", "il-custode-del-vuoto-2": "libri/il-custode-del-vuoto/capitolo-2",
  "il-custode-del-vuoto-3": "libri/il-custode-del-vuoto/capitolo-3"
};
Object.keys(OLD).forEach(name => {
  const to = SITE + OLD[name] + "/it/";
  write("voci/storie-senza-cornice/" + name + ".html",
    '<!DOCTYPE html>\n<html lang="it">\n<head>\n  <meta charset="UTF-8">\n  <title>The Forgotten Shelf</title>\n' +
    '  <link rel="canonical" href="' + to + '">\n  <meta http-equiv="refresh" content="0; url=' + to + '">\n</head>\n' +
    '<body style="background: #000"><a href="' + to + '">The Forgotten Shelf</a></body>\n</html>\n');
});

/* ---------- sitemap: solo le pagine aperte al pubblico (niente sezioni dietro password) ---------- */
const PAGES = ["", "racconti-brevi/", "libri/", "ni-arh/", "agenda/", "generatore-di-mappe/", "schemi/", "impaginatore-manga/", "turista-per-caso/"];
const all = PAGES.map(p => SITE + p).concat(urls);
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  all.map(u => "  <url><loc>" + u + "</loc></url>").join("\n") + "\n</urlset>\n");
console.log(urls.length + " pagine di opere, " + all.length + " indirizzi nella sitemap");
