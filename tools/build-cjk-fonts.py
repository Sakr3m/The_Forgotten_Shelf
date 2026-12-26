#!/usr/bin/env python3
"""Rigenera i font per giapponese, cinese e coreano del sito.

Prende Noto Serif (JP, SC, TC, KR) SemiBold e tiene solo i caratteri di tutti i testi dei file js/i18n/<lingua>.js.
Va rilanciato ogni volta che cambia un testo in queste lingue: un carattere che manca ricade sul font di sistema,
che non è ridotto al 75%, e nella stessa parola si vedono ideogrammi di grandezze diverse.

Uso:  python3 tools/build-cjk-fonts.py <cartella con node_modules>
      (serve:  npm install @expo-google-fonts/noto-serif-jp @expo-google-fonts/noto-serif-sc @expo-google-fonts/noto-serif-tc @expo-google-fonts/noto-serif-kr
               pip install fonttools brotli)
"""
import json
import re
import sys
from pathlib import Path

from fontTools import subset

root = Path(__file__).resolve().parent.parent
nm = Path(sys.argv[1]) / "node_modules" / "@expo-google-fonts"
i18n = (root / "js" / "i18n.js").read_text(encoding="utf-8")  # elenco delle lingue

# lingua -> (pacchetto del font, nome file in uscita)
targets = {
    "ja": ("noto-serif-jp", "NotoSerifJP_600SemiBold.ttf", "tfs-serif-jp-600.woff2"),
    "zh-CN": ("noto-serif-sc", "NotoSerifSC_600SemiBold.ttf", "tfs-serif-sc-600.woff2"),
    "zh-TW": ("noto-serif-tc", "NotoSerifTC_600SemiBold.ttf", "tfs-serif-tc-600.woff2"),
    "ko": ("noto-serif-kr", "NotoSerifKR_600SemiBold.ttf", "tfs-serif-kr-600.woff2"),
}

# i testi che stanno nei dati e non in js/i18n: titoli delle teorie videoludiche
def walk(node, lang):
    if isinstance(node, dict):
        if isinstance(node.get(lang), str):
            yield node[lang]
        for v in node.values():
            yield from walk(v, lang)
    elif isinstance(node, list):
        for v in node:
            yield from walk(v, lang)


theories = json.loads((root / "teorie-videoludiche" / "teorie.json").read_text(encoding="utf-8"))

for key, (pkg, ttf, out) in targets.items():
    block = (root / "js" / "i18n" / f"{key}.js").read_text(encoding="utf-8")
    texts = re.findall(r'"[A-Za-z0-9_.-]+": "((?:[^"\\]|\\.)*)"', block)  # tutti i testi: un carattere mancante esce più grande degli altri
    # anche i nomi brevi delle varianti cinesi (tag in i18n.js), che compaiono accanto ai pallini
    tags = re.findall(r'tag: "([^"]*)"', i18n) if key in ("zh-CN", "zh-TW") else []
    chars = "".join(sorted({c for t in texts + tags + list(walk(theories, key)) for c in t if ord(c) > 127}))
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.hinting = False
    font = subset.load_font(str(nm / pkg / "600SemiBold" / ttf), opts)
    s = subset.Subsetter(opts)
    s.populate(text=chars)
    s.subset(font)
    dest = root / "assets" / "fonts" / out
    subset.save_font(font, str(dest), opts)
    print(f"{out}: {len(chars)} caratteri, {dest.stat().st_size} byte")
