import json
from faelles import *
from hjem_tekst import T, TOOLS
import jagt
PH = dict(da="Foto", en="Photo", de="Foto", es="Foto", fr="Photo", ja="写真", ko="사진", nl="Foto", no="Foto", sv="Foto", zh="照片")
EN_WB = {"nl", "no", "sv"}
def build(l):
    t = T[l]; wl = "en" if l in EN_WB else HREF.get(l, l) if l == "zh" else l; has = l in JP
    W, H = 2400, 520
    hills = f'<svg class="hills" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#9CC3DF" d="{ridge(W,H,150,20,46,90,24,111)}"/><path fill="#4E8C8C" d="{ridge(W,H,240,18,76,150,34,223)}"/><path fill="#0B2218" d="{ridge(W,H,360,16,90,220,44,377)}"/></svg>'
    ph = lambda src, alt, c="", h=1391: f'<figure class="ph {c}"><img src="{src}" width="640" height="{h}" alt="{e(alt)}" loading="lazy"></figure>'
    if has:
        q = [x for x in jagt.quiz("de" if l == "de" else l, l) if "i" in x][1]
        opts = "".join(f'<button type="button" data-ok="{int(n == q["c"])}">{e(o)}</button>' for n, o in enumerate(q["o"]))
        card = f'''<div class="card" data-r="{e(t["right"])}" data-w="{e(jagt.T[l]["itis"].replace("{a}", q["o"][q["c"]]))}"><div class="pic"><img src="/assets/jp/a/{q["i"]}.webp" alt="" width="1000" height="667" loading="lazy" style="object-position:50% {jagt.FOK.get(q["i"], 35)}%"><small><a href="{e(q["cr"]["p"])}">{e(jagt.T[l]["photo"])}: {e(q["cr"]["a"])}, {e(q["cr"]["l"])}</a></small></div>
<h3>{e(q["q"])}</h3><div class="opts">{opts}</div><div class="ans" aria-live="polite" hidden><b></b><p>{q["x"]}</p><a class="btn w" href="{JP[l]}">{e(t["d_go"])}</a></div></div>'''
        side, jpurl, st = card, JP[l], f'<a class="btn dark" href="{store("jp", l, "gb" if l == "en" else None)}">{e(t["store"])}</a>'
    else: side, jpurl, st = ph("/assets/jp/s/home-en.webp", t["d"]), JP["en"], ""
    tools = "".join(f'<li><a href="{u}">{e(n)}</a></li>' for u, n in TOOLS[l])
    sl = "da" if l == "da" else "en"; s1 = "/assets/apps/screens/sayless-a" + ("" if sl == "da" else "-en") + ".webp"
    redir = '''<script>(function(){var L=["da","en","de","es","fr","ja","ko","nl","no","sv","zh"],s=null;try{s=localStorage.getItem("webspindLang")}catch(e){}if(L.indexOf(s)<0){s="en";var n=navigator.languages||[navigator.language||"en"];for(var i=0;i<n.length;i++){var c=String(n[i]).slice(0,2).toLowerCase();if(c==="nb"||c==="nn")c="no";if(L.indexOf(c)>=0){s=c;break}}}if(s!=="da")location.replace("/"+s+"/"+location.search+location.hash)})()</script>\n''' if l == "da" else ""
    body = f'''<a class="skip" href="#main">{e(t["skip"])}</a>
<header class="top"><a class="ws" href="{HOME[l]}">Webspind</a><nav>{langpick(l, HOME, t["lang"])}</nav></header>
<main id="main">
<section class="hero" id="apps"><div class="say"><h1>{e(t["h"])}</h1><p>{e(t["sub"])}</p></div>
<button type="button" class="bird"><img src="/assets/wb/robin-sang.webp" width="1057" height="1500" alt="" fetchpriority="high"><svg class="song" viewBox="0 0 200 200" aria-hidden="true"><path d="M70 75q-34 25 0 50"/><path d="M48 55q-62 45 0 90"/><path d="M26 35q-90 65 0 130"/></svg><span>{e(t["tap"])}</span></button></section>
<section class="morning" id="wakebird"><div class="txt"><img class="ic" src="/assets/wb/icon.webp" alt="Wakebird" width="512" height="512"><h2>{e(t["m"])}</h2><p>{e(t["m_p"])}</p><div class="go"><a class="btn blue" href="{WB[l]}">{e(t["m_go"])}</a><a class="btn lite" href="{store("wb", l)}">{e(t["store"])}</a></div></div>
<div class="duo">{ph(f"/assets/wb/s/home-{wl}.webp", t["m"], "a")}{ph(f"/assets/wb/s/reveal-{wl}.webp", t["m_p"], "b")}</div>{hills}</section>
<section class="forest" id="jagtproven"><div class="wood" aria-hidden="true"></div><div class="txt"><img class="ic" src="/assets/jp/icon.webp" alt="{e(JPN.get(l, JPN["en"]))}" width="512" height="512"><h2>{e(t["d"])}</h2><p>{e(t["d_p"])}</p><div class="go"><a class="btn green" href="{jpurl}">{e(t["d_go"])}</a>{st}</div></div>
<div class="side">{side}</div><div class="bj" aria-hidden="true"><img class="on" data-m="klar" src="/assets/jp/b-klar.webp" alt="" loading="lazy"><img data-m="jubel" src="/assets/jp/b-jubel.webp" alt="" loading="lazy"><img data-m="peger" src="/assets/jp/b-peger.webp" alt="" loading="lazy"></div><img class="fern" src="/assets/jp/bregner.webp" alt="" width="1344" height="536" loading="lazy"></section>
<section class="evening" id="sayless"><picture><source media="(max-width:900px)" srcset="/assets/apps/sayless-fest-m.webp"><img src="/assets/apps/sayless-fest.webp" alt="" width="2000" height="1125" loading="lazy"></picture><div class="txt"><img class="ic" src="/assets/apps/icons/sayless.webp" alt="Say Less" width="256" height="256"><h2>{e(t["ev"])}</h2><p>{e(t["ev_p"])}</p><p class="soon">{e(t["ev_s"])}</p><div class="go"><a class="btn w" href="https://sayless.day/">{e(t["ev_go"])}</a></div></div></section>
<section class="me" id="jakob"><img src="/assets/jakob.webp" width="360" height="360" alt="Jakob Munch-Brandt" loading="lazy"><div><h2>{e(t["me"])}</h2><p>{e(t["me_p"])}</p><div class="go"><a class="btn w" href="mailto:webspind@gmail.com">{e(t["mail"])}</a></div></div></section>
<section class="tools" id="dronecamp"><h3>{e(t["tools"])}</h3><ul>{tools}</ul></section>
</main>
<footer><nav><a href="{"/privacy/" if l == "da" else "/en/privacy/"}">{e(t["privacy"])}</a><a href="{sup(l)}">{e(t["support"])}</a><a href="mailto:webspind@gmail.com">webspind@gmail.com</a><a href="{WB[l]}#credits">{e(PH[l])}: Jacob Spinks, CC BY 2.0</a><span>© 2027 Jakob Munch-Brandt</span></nav></footer>'''
    ld = redir + '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "Person", "name": "Jakob Munch-Brandt", "url": SITE, "email": "webspind@gmail.com"}) + "</script>\n"
    write(HOME[l], doc(l, HOME[l], t["title"], t["desc"], "hjem", "hjem", body, HOME, "#0A35B5", "/assets/og-hjem.jpg", ld, '<link rel="preload" href="/assets/f/familjen.woff2" as="font" type="font/woff2" crossorigin>'))
if __name__ == "__main__":
    for l in LANGS: build(l)
