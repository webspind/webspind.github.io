import json, os, sys
from faelles import *
from wb_tekst import T
SRC = "/Volumes/Kingston/WebSpindBuild/wb-merge/mine/Wakebird/Resources/"
CRED = json.load(open(os.path.join(ROOT, "byg/wb_credits.json")))
PHOTO = json.load(open(os.path.join(ROOT, "byg/wb_photos.json")))
from wb_navne import NAVN
slug = lambda s: s.lower().replace(" ", "-")
# feet of each cut-out (share of its box), height relative to the slot, looks to the right in the file
B = {"blackbird": (.30, .85, 1.08, 0), "robin": (.42, .96, .84, 0), "chaffinch": (.68, .95, .84, 1), "chiffchaff": (.44, .93, .74, 1), "cuckoo": (.2, .74, 1.3, 1),
     "wren": (.6, .95, .68, 1), "song-thrush": (.5, .97, 1.02, 1), "great-tit": (.5, .95, .82, 0), "american-robin": (.6, .95, 1.0, 1), "northern-cardinal": (.31, .64, 1.08, 0),
     "song-sparrow": (.72, .88, .84, 1), "wood-thrush": (.5, .84, 1.02, 0), "carolina-wren": (.36, .9, .8, 1), "nuthatch": (.4, .88, .8, 0), "skylark": (.6, .97, .6, 1),
     "hoopoe": (.42, .85, 1.0, 0), "laughing-kookaburra": (.5, .93, 1.1, 0), "tawny-owl": (.45, .78, 1.15, 0), "blue-tit": (.3, .97, .74, 1)}
from PIL import Image
SIZE = {b: Image.open(f"{ROOT}/assets/wb/b/{b}.webp").size for b in B}
CH = ["nordic-forest", "english-garden", "american-woods"]
FLOCK = [("nordic-forest", "blackbird"), ("english-garden", "robin"), ("american-woods", "northern-cardinal"), ("danish-beech", "nuthatch"), ("raised-bog", "skylark"), ("mediterranean", "hoopoe"),
         ("australian-bush", "laughing-kookaburra"), ("spring-dawn", "chiffchaff"), ("midsummer", "wren"), ("autumn-dawn", "tawny-owl"), ("winter-dawn", "great-tit")]
BYID = {c["id"]: c for c in CRED}
APPL = dict(zh="zh-Hans", nl="en", no="en", sv="en")

def img(b, flip=0, lazy=False):
    fx, fy, s, r = B[b]; w, h = SIZE[b]
    return f'<img src="/assets/wb/b/{b}.webp" alt="" width="{w}" height="{h}" style="--fx:{1-fx if flip else fx};--fy:{fy};--s:{s};--m:{-1 if flip else 1}"{" loading=lazy" if lazy else ""}>'

from functools import lru_cache
@lru_cache
def scene():
    W, H = 2880, 620
    return (f'<svg class="woods" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
            f'<path class="r1" d="{ridge(W,H,150,20,46,90,24,111)}"/><path class="r2" d="{ridge(W,H,240,18,76,150,34,223)}"/><path class="r3" d="{ridge(W,H,360,16,90,220,44,377)}"/></svg>')

def stars():
    r = rng(5); s = ""
    for _ in range(90):
        b = r(); s += f'<circle cx="{r()*1440:.0f}" cy="{r()*760:.0f}" r="{2.3 if b>.93 else .6+b*.9:.1f}" opacity="{.35+r()*.6:.2f}"/>'
    return f'<svg class="stars" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{s}</svg>'

GREN = json.load(open(os.path.join(ROOT, 'byg/gren.json')))
def phone(name, l, alt, cls=""):
    return f'<figure class="ph {cls}"><img src="/assets/wb/s/{name}-{APPL.get(l,l)}.webp" width="640" height="1391" alt="{e(alt)}" loading="lazy"></figure>'

def build(l):
    t = T[l]; nm = lambda b: NAVN[b][LANGS.index(l)]
    data = dict(ch={c: [slug(x["bird"]["en"]) for x in BYID[c]["credits"]] for c in CH}, n={b: nm(b) for b in B},
                b={b: dict(w=SIZE[b][0], h=SIZE[b][1], f=B[b]) for b in B}, woke=t["woke"], h=t["h"], sub=t["sub"], tap=t["tap"], start=t["start"], stop=t["stop"], ampm=l == "en")
    opts = "".join(f'<label><input type="radio" name="kor" value="{c}"{" checked" if i==0 else ""}><span>{e(t["c%d"%(i+1)])}</span></label>' for i, c in enumerate(CH))
    slots = "".join(f'<button class="slot s{i}" type="button" disabled><span class="bw"></span><svg class="arcs" viewBox="0 0 40 60" aria-hidden="true"><path d="M8 20q8 10 0 20M18 12q14 18 0 36M28 4q20 26 0 52"/></svg><b></b></button>' for i in range(5))
    def step(k): return (f'<div class="dial" data-k="{k}"><button type="button" data-d="1" aria-label="{e(t[dict(h="hour",m="minute")[k]])}: {e(t["up"])}"><svg viewBox="0 0 24 12"><path d="M4 10l8-7 8 7"/></svg></button>'
                         f'<output>{dict(h="06",m="45")[k]}</output><button type="button" data-d="-1" aria-label="{e(t[dict(h="hour",m="minute")[k]])}: {e(t["down"])}"><svg viewBox="0 0 24 12"><path d="M4 2l8 7 8-7"/></svg></button></div>')
    flock = "".join(f'<li style="--t:{GREN["t"][i]}"><button type="button" data-solo="{c}-solo-{[slug(x["bird"]["en"]) for x in BYID[c]["credits"]].index(b)}"><span class="bw">{img(b, lazy=True)}</span><b>{e(t["cn"][i])}</b><i>{e(nm(b))}</i></button></li>' for i, (c, b) in enumerate(FLOCK))
    rings = "".join(f'<li style="--i:{i}"><svg viewBox="0 0 60 90" aria-hidden="true"><path d="M10 33q8 12 0 24M22 22q16 23 0 46M34 11q24 34 0 68"/></svg><time data-plus="{i*2}"></time></li>' for i in range(6))
    bell = f'<li class="bell"><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 4c-9 0-14 7-14 16 0 12-4 15-6 19h40c-2-4-6-7-6-19 0-9-5-16-14-16zM18 43a6 6 0 0 0 12 0"/></svg><time data-plus="12"></time><span>{e(t["bell"])}</span></li>'
    qs = "".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in t["q"])
    cs = []; seen = set()
    for c in CRED:
        for x in c["credits"]:
            if x["page"] in seen: continue
            seen.add(x["page"]); cs.append(f'<li><a href="{e(x["page"])}">{e(NAVN.get(slug(x["bird"]["en"]),[x["bird"]["en"]]*11)[LANGS.index(l)])}</a>, {e(x["artist"])}, <a href="{e(x["licenseUrl"] or "https://creativecommons.org/publicdomain/mark/1.0/")}">{e(x["license"])}</a></li>')
    cp = [f'<li><a href="{e(p["page"])}">{e(nm(p["id"]))}</a>, {e(p["artist"])}, <a href="{e(p["licenseUrl"] or "https://creativecommons.org/publicdomain/mark/1.0/")}">{e(p["license"])}</a></li>' for p in PHOTO if p["id"] in B]
    cp.append('<li><a href="https://commons.wikimedia.org/wiki/File:Singing_Robin_(12255436366).jpg">Singing Robin</a>, Jacob Spinks, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a></li>')
    note = f'<p class="note">{e(t["applang"])}</p>' if t["applang"] else ""
    jp = f'<a href="{JP[l]}">{e(JPN[l])}</a>' if l in JP else ""
    body = f'''<a class="skip" href="#main">{e(t["skip"])}</a>
<header class="top"><a class="ws" href="{HOME[l]}">Webspind</a><nav>{langpick(l, WB, t["lang"])}<a class="get" href="{store("wb", l)}">{e(t["get"])}</a></nav></header>
<main id="main">
<section class="alarm" data-state="set">
 <div class="sky" aria-hidden="true">{stars()}<div class="sun"></div><div class="moon"><i></i><i></i><i></i><i></i><i></i></div>{scene()}</div>
 <div class="say" aria-live="polite"><h1>{e(t["h"])}</h1><p class="sub">{e(t["sub"])}</p></div>
 <div class="clock" role="group" aria-label="{e(t["alarm_l"])}">{step("h")}<span class="colon">:</span>{step("m")}<small class="ap" hidden></small></div>
 <div class="perch"><img class="br b1" src="/assets/wb/b/branch.webp" width="1344" height="384" alt=""><img class="br b2" src="/assets/wb/b/branch.webp" width="1344" height="384" alt="">{slots}</div>
 <div class="ctl"><fieldset class="kor"><legend class="vh">{e(t["choose"])}</legend>{opts}</fieldset>
 <div class="go"><button class="big" type="button">{e(t["start"])}</button><a class="big done" href="{store("wb", l)}">{e(t["store"])}</a><button class="lite done" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4.6 15a8 8 0 1 0 1-8.400L4 10"/></svg><span>{e(t["again"])}</span></button></div>
 <p class="hint"><span class="h-set">{e(t["sound"])}</span><span class="done">{e(t["free"])}</span></p></div>
</section>
<div class="morning"><section class="who"><div class="txt"><h2>{e(t["who"])}</h2><p>{e(t["who_p"])}</p></div>{phone("reveal", l, t["who"], "p1")}{phone("book", l, t["who"], "p2")}</section>
<section class="ret"><div class="txt"><h2>{e(t["ret"])}</h2><p>{e(t["ret_p"])}</p></div><ol class="rings">{rings}{bell}</ol><p class="small">{e(t["ret_s"])}</p></section>
<section class="flock"><div class="txt"><h2>{e(t["flock"])}</h2><p>{e(t["flock_p"])}</p></div><div class="long" style="--r:{GREN['r']:.3f}" tabindex="0" role="group" aria-label="{e(t["flock"])}"><ul>{flock}</ul></div>
<img class="cl c1" src="/assets/wb/sky.webp" alt="" loading="lazy"><img class="cl c2" src="/assets/wb/sky.webp" alt="" loading="lazy">{scene()}</section></div>
<div class="evening"><section class="set"><div class="sky2" aria-hidden="true">{stars()}</div>{phone("alarm", l, t["set"], "p1")}<div class="txt"><h2>{e(t["set"])}</h2><p>{e(t["set_p"])}</p>{note}</div></section>
<section class="qa">{qs}</section></div>
<section class="end"><i class="sun2"></i>{scene()}<img class="rob" src="/assets/wb/robin-sang.webp" width="1057" height="1500" alt="" loading="lazy"><div><img class="ic" src="/assets/wb/icon.webp" width="512" height="512" alt=""><h2>{e(t["end"])}</h2><a class="big" href="{store("wb", l)}">{e(t["store"])}</a><p>{e(t["need"])} {e(t["free"])}</p></div></section>
</main>
<footer><details class="cred" id="credits"><summary>{e(t["cred"])}</summary><p>{e(t["cred_s"])}</p><ul>{"".join(cs)}</ul><p>{e(t["cred_p"])}</p><ul>{"".join(cp)}</ul></details>
<nav><a href="{HOME[l]}">{e(t["apps"])}</a>{jp}<a href="{priv_wb(l)}">{e(t["privacy"])}</a><a href="{sup(l)}">{e(t["support"])}</a><span>© 2027 Webspind</span></nav></footer>
<script type="application/json" id="d">{json.dumps(data, ensure_ascii=False, separators=(",", ":"))}</script>'''
    ld = '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Wakebird", "operatingSystem": "iOS", "applicationCategory": "LifestyleApplication", "url": SITE + WB[l], "installUrl": store("wb", l)}) + "</script>\n"
    pre = '<link rel="preload" href="/assets/f/manrope-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>'
    write(WB[l], doc(l, WB[l], t["title"], t["desc"], "wakebird", "wakebird", body, WB, "#020A2B", "/assets/wb/og.jpg", ld, pre))

if __name__ == "__main__":
    for l in LANGS:
        if l in T: build(l); print(WB[l])
