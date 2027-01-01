"""Shared shell for the new pages: languages, addresses, head, header, footer."""
import html, json, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://webspind.com"
LANGS = ["da", "en", "de", "es", "fr", "ja", "ko", "nl", "no", "sv", "zh"]
NAMES = dict(da="Dansk", en="English", de="Deutsch", es="Español", fr="Français", ja="日本語", ko="한국어", nl="Nederlands", no="Norsk", sv="Svenska", zh="简体中文")
HREF = dict(zh="zh-Hans", no="nb")
HOME = {l: "/" if l == "da" else f"/{l}/" for l in LANGS}
WB = {l: "/wakebird/" if l == "da" else f"/{l}/wakebird/" for l in LANGS}
JP = dict(da="/jagtproven/", en="/en/dsc1-practice-test/", de="/de/jagdschein/", fr="/fr/permis-de-chasse/", nl="/nl/jachtexamen/",
          no="/no/jegerproven/", sv="/sv/jagarexamen/", ja="/ja/shuryo-menkyo/")
JPN = dict(da="Jagtprøven", en="DSC1 Practice Test", de="Jagdschein", fr="Permis de chasse", nl="Jachtexamen", no="Jegerprøven", sv="Jägarexamen", ja="狩猟免許試験対策")
CC = dict(da="dk", en="us", de="de", es="es", fr="fr", ja="jp", ko="kr", nl="nl", no="no", sv="se", zh="us")
def store(app, lang, cc=None): return f"https://apps.apple.com/{cc or CC[lang]}/app/id{dict(wb=6820910324, jp=6811615877)[app]}"
def e(s): return html.escape(s, quote=True)
def priv_wb(l): return "/privacy/wakebird.html" if l == "da" else "/en/privacy/wakebird.html"
def sup(l): return "/support.html" if l == "da" else "/en/support.html"
STAMP = "1"

def alternates(paths):
    out = "".join(f'<link rel="alternate" hreflang="{HREF.get(l, l)}" href="{SITE}{p}">' for l, p in paths.items())
    return out + f'<link rel="alternate" hreflang="x-default" href="{SITE}{paths["en"]}">'

def langpick(lang, paths, label):
    items = "".join(f'<li><a href="{p}" hreflang="{HREF.get(l, l)}" lang="{HREF.get(l, l)}" data-lang="{l}"{" aria-current=page" if l == lang else ""}>{NAMES[l]}</a></li>' for l, p in paths.items())
    return f'<details class="lp"><summary aria-label="{e(label)}: {NAMES[lang]}"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="8"/><path d="M2 10h16M10 2c5 5 5 11 0 16M10 2c-5 5-5 11 0 16"/></svg>{NAMES[lang]}</summary><ul>{items}</ul></details>'

def doc(lang, path, title, desc, css, js, body, paths, theme, og, ld="", preload=""):
    return f'''<!doctype html>
<html lang="{HREF.get(lang, lang)}" data-l="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE}{path}">
{alternates(paths)}
<meta name="theme-color" content="{theme}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}{og}"><meta property="og:url" content="{SITE}{path}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
{preload}<link rel="stylesheet" href="/assets/n/bund.css?{STAMP}"><link rel="stylesheet" href="/assets/n/{css}.css?{STAMP}">
{ld}</head>
<body>
{body}
<script src="/assets/n/bund.js?{STAMP}"></script>{f'<script src="/assets/n/{js}.js?{STAMP}"></script>' if js else ""}
</body>
</html>
'''

def write(path, s):
    if path.startswith("/fr/"): s = s.replace(" ?", "\u00a0?").replace(" !", "\u00a0!").replace(" : ", "\u00a0: ").replace("« ", "«\u00a0").replace(" »", "\u00a0»")
    if path.startswith("/zh/"): s = s.replace("鸟儿", "鸟\u2060儿")
    f = os.path.join(ROOT, path.strip("/"), "index.html"); os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, "w", encoding="utf-8").write(s)

def rng(seed):
    s = [seed & 0xffffffff]
    def r():
        s[0] = (s[0] * 1664525 + 1013904223) & 0xffffffff
        return s[0] / 2**32
    return r

def tree(x, y, h):
    w = h * .36; R, L = [], []
    for i in range(1, 6):
        yy = y - h + h * i / 5; ww = w * (i / 5) * .56
        R.append(f"L{x+ww:.0f} {yy:.0f}L{x+ww*.5:.0f} {yy-h*.035:.0f}")
        L.insert(0, f"L{x-ww*.5:.0f} {yy-h*.035:.0f}L{x-ww:.0f} {yy:.0f}")
    return f"M{x:.0f} {y-h:.0f}" + "".join(R) + "".join(L) + "Z"

def ridge(w, hh, y, amp, h0, h1, gap, seed):
    r = rng(seed); f = lambda x: y + math.sin(x / 206 + y) * amp + math.sin(x / 78 + y * 2) * amp * .35
    d = f"M0 {hh}L0 {f(0):.0f}" + "".join(f"L{x} {f(x):.0f}" for x in range(0, w + 1, 40)) + f"L{w} {hh}Z"; x = -20.
    while x < w + 30:
        d += tree(x, f(x) + 10, h0 + r() * (h1 - h0)); x += gap * (.55 + r() * .9)
    return d
