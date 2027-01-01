import json, os, re, subprocess, sys
from faelles import *
from jp_tekst import T
R = "/Volumes/Kingston/WebSpindBuild/jp-v2/src29n/Jagtproven/"
OUT = f"{ROOT}/assets/jp"
# ("photo", right id, wrong ids) or question id. Easy to hard, no weapons, nothing that changes with the season.
Q = {
 "da": ("", [("raavildt","daavildt","sikavildt"),("graevling","maarhund","vaskebjoern"),"T-419",("daavildt","kronvildt","sikavildt"),"T-323",("maarhund","vaskebjoern","graevling"),("skovsneppe","dobbeltbekkasin","agerhoene"),"T-336",("skovmaar","husmaar","ilder"),"T-634"]),
 "de": ("_de", [("raavildt","kronvildt","daavildt"),"DE-E-055",("graevling","maarhund","vaskebjoern"),("gamswild","steinwild","muflon"),"DE-C-044",("maarhund","vaskebjoern","graevling"),"DE-T-182",("daavildt","sikavildt","kronvildt"),"DE-T-047",("skovmaar","husmaar","ilder")]),
 "at": ("_at", [("murmeltier","vildkanin","bisamrotte"),("gamswild","steinwild","muflon"),"AT-E-014",("luchs","wildkatze","goldschakal"),"AT-E-023",("raavildt","kronvildt","daavildt"),("steinwild","gamswild","muflon"),"AT-E-015",("skovmaar","husmaar","ilder"),"AT-E-029"]),
 "ch": ("_ch", [("murmeltier","vildkanin","bisamrotte"),("steinwild","gamswild","muflon"),"CH-C-044",("gamswild","steinwild","raavildt"),"CH-E-033",("luchs","wildkatze","wolf"),"CH-C-062",("laekat","brud","ilder"),"CH-C-068",("skovmaar","husmaar","ilder")]),
 "en": ("_gb", [("kronvildt","daavildt","sikavildt"),("raavildt","muntjac","chinese_water_deer"),"GB-C-001",("daavildt","kronvildt","sikavildt"),"GB-C-006",("muntjac","raavildt","chinese_water_deer"),"GB-C-022",("chinese_water_deer","muntjac","raavildt"),("sikavildt","kronvildt","daavildt"),"GB-C-036"]),
 "fr": ("_fr", [("raavildt","daavildt","kronvildt"),("graevling","vaskebjoern","maarhund"),"FR-C-005",("gamswild","steinwild","muflon"),"FR-C-003",("sumpbaever","bisamrotte","baever"),("muflon","steinwild","gamswild"),"FR-C-014",("skovmaar","husmaar","ilder"),"FR-C-001"]),
 "nl": ("_nl", [("raavildt","daavildt","kronvildt"),("graevling","maarhund","vaskebjoern"),"NL-C-002",("fasan",),"NL-C-061",("maarhund","vaskebjoern","graevling"),("ilder","husmaar","skovmaar"),"NL-C-032",("skovmaar","husmaar","ilder"),"NL-C-039"]),
 "no": ("_nb", [("elchwild","kronvildt","villrein"),("raavildt","daavildt","kronvildt"),"NO-C-004",("fjellrev","raev","schneehase"),"NO-A-014",("jerv","graevling","brunbjoern"),("luchs","wolf","fjellrev"),"NO-A-026",("skovmaar","mink","ilder"),"NO-A-001"]),
 "sv": ("_sv", [("elchwild","kronvildt","villrein"),("raavildt","daavildt","kronvildt"),"SE-A-033",("jerv","graevling","brunbjoern"),"SE-C-035",("luchs","wolf","fjellrev"),("daavildt","kronvildt","sikavildt"),"SE-C-020",("skovmaar","mink","ilder"),"SE-A-001"]),
 "ja": ("_ja", [("sikavildt","nihon_kamoshika","vildsvin"),("tanuki","nihon_anaguma","vaskebjoern"),"JP-C-047",("kiji","yamadori","haselwild"),"JP-C-049",("tsukinowaguma","brunbjoern","vaskebjoern"),("hakubishin","nihon_ten","tanuki"),"JP-C-010",("graaand","karugamo","spidsand"),"JP-C-018"]),
}
WALL = dict(da="kronvildt raev graaand hare skovmaar maarhund", de="kronvildt raev gamswild hare vildsvin luchs", en="kronvildt raev fasan hare skovmaar graaand", fr="kronvildt raev gamswild vildsvin murmeltier muflon",
            nl="kronvildt raev graaand hare fasan graevling", no="elchwild raev fjellrev jerv luchs skovmaar", sv="elchwild raev vildsvin jerv luchs daavildt", ja="sikavildt raev kiji tanuki hakubishin graaand")
CAP = dict(da="da", de="de-DE", en="en-GB", fr="fr-FR", nl="nl-NL", no="no", sv="sv", ja="ja")
# Where the head is, top to bottom in percent of what can be cropped away.
FOK = dict(chinese_water_deer=38, daavildt=28, elchwild=25, fasan=38, fjellrev=42, gamswild=65, graaand=15, graevling=36, hakubishin=45, ilder=55, jerv=36, kiji=6, kronvildt=36, laekat=48, luchs=62, maarhund=50, muflon=15, muntjac=14, murmeltier=18, raavildt=10, sikavildt=78, skovmaar=32, skovsneppe=45, steinwild=58, sumpbaever=45, tanuki=22, tsukinowaguma=10)
md = lambda s: re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", e(s))
load = lambda f: json.load(open(f"{R}Resources/{f}.json"))
used = set()
LIC = {"Public domain": "https://creativecommons.org/publicdomain/mark/1.0/"}

def credit(c, l): return dict(a=c["author"], l=c["license"].split(" (")[0], u=c.get("licenseURL") or LIC["Public domain"], p=c["sourceURL"])

def quiz(k, l):
    suf, items = Q[k]; qs = {x["id"]: x for x in load("questions" + suf)["questions"]}; sp = {x["id"]: x for x in load("species" + suf)["species"]}; cr = {x["id"]: x for x in load("credits" + suf)["credits"]}
    r = rng(sum(map(ord, k)) * 31); out = []
    for it in items:
        if isinstance(it, tuple):
            a, *w = it
            if not w: w = [x["id"] for x in sp.values() if x["group"] == sp[a]["group"] and x["id"] != a][:2]
            used.add(a); o = [sp[a]["danishName"]] + [sp[x]["danishName"] for x in w]
            mark = sp[a]["fieldMarks"][0].rstrip(".。")
            out.append(dict(i=a, y=FOK.get(a, 35), q=T[l]["ph"], o=o, c=0, x=md(mark + ("。" if l == "ja" else ".")), cr=credit(cr[a], l)))
        else:
            q = qs[it]; o = sorted(q["options"], key=lambda z: z["id"] != q["correct"])
            out.append(dict(q=q["prompt"], o=[z["text"] for z in o], c=0, x=md(q.get("brief") or q["explanation"])))
        q = out[-1]; perm = list(range(len(q["o"])))
        for n in range(len(perm) - 1, 0, -1):
            j = int(r() * (n + 1)); perm[n], perm[j] = perm[j], perm[n]
        q["o"] = [q["o"][p] for p in perm]; q["c"] = perm.index(0)
    return out

def build(l):
    t = T[l]; eds = ["de", "at", "ch"] if l == "de" else [l]
    data = dict(q={k: quiz(k, l) for k in eds}, fact={"at": t.get("fact_at"), "ch": t.get("fact_ch")}, **{k: t[k] for k in ("right", "wrong", "itis", "next", "res", "of", "t3", "t2", "t1", "missed", "photo")}, f=t["fact"])
    suf = Q[l][0]; sp = {x["id"]: x for x in load("species" + suf)["species"]}; cr = {x["id"]: x for x in load("credits" + suf)["credits"]}
    wall = WALL[l].split(); used.update(wall)
    pics = "".join(f'<figure><img src="/assets/jp/a/{i}.webp" alt="{e(sp[i]["danishName"])}" loading="lazy" width="1200" height="801"><figcaption>{e(sp[i]["danishName"])}</figcaption></figure>' for i in wall)
    cs = {}
    for k in eds:
        for q in data["q"][k]:
            if "cr" in q: cs[q["i"]] = (q["o"][q["c"]], q["cr"])
    for i in wall: cs.setdefault(i, (sp[i]["danishName"], credit(cr[i], l)))
    creds = "".join(f'<li><a href="{e(c["p"])}">{e(n)}</a>, {e(c["a"])}, <a href="{e(c["u"])}">{e(c["l"])}</a></li>' for n, c in cs.values())
    ph = lambda n, alt: f'<figure class="ph"><img src="/assets/jp/s/{n}-{l}.webp" width="640" height="1391" alt="{e(alt)}" loading="lazy"></figure>'
    nums = "".join(f"<li><b>{e(a)}</b><span>{e(b)}</span></li>" for a, b in t["nums"])
    qa = "".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in t["q"])
    links = f'<section class="more"><h2>{e(t["more"])}</h2><ul>' + "".join(f'<li><a href="{u}">{e(n)}</a></li>' for u, n in t["links"]) + "</ul></section>" if t["links"] else ""
    land = '<div class="land" role="group" aria-label="Land"><button type="button" data-k="de" aria-pressed="true">Deutschland</button><button type="button" data-k="at" aria-pressed="false">Österreich</button><button type="button" data-k="ch" aria-pressed="false">Schweiz</button></div>' if l == "de" else ""
    st = store("jp", l, "gb" if l == "en" else None)
    body = f'''<a class="skip" href="#main">{e(t["skip"])}</a>
<header class="top"><a class="ws" href="{HOME[l]}">Webspind</a><nav>{langpick(l, JP, t["lang"])}<a class="get" href="{st}">{e(t["get"])}</a></nav></header>
<main id="main">
<section class="hero"><div class="wood" aria-hidden="true"></div>
 <div class="say"><h1>{e(t["h"])}</h1><p>{e(t["sub"])}</p>{land}</div>
 <div class="bj" aria-hidden="true"><img class="on" data-m="klar" src="/assets/jp/b-klar.webp" alt=""><img data-m="jubel" src="/assets/jp/b-jubel.webp" alt=""><img data-m="peger" src="/assets/jp/b-peger.webp" alt=""><img data-m="kort" src="/assets/jp/b-kort.webp" alt=""></div>
 <div class="card" id="quiz"><div class="bar"><i></i></div><div class="inner" aria-live="polite"></div>
  <div class="end-of" hidden><svg class="dial" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" pathLength="100"/><circle class="v" cx="100" cy="100" r="84" pathLength="100"/></svg><p class="score"><b></b><span>{e(t["of"])}</span></p><h2 tabindex="-1"></h2><p class="fact"></p><div class="miss"></div><div class="go"><a class="big" href="{st}">{e(t["store"])}</a><button type="button" class="lite">{e(t["again"])}</button></div></div></div>
 <img class="fern" src="/assets/jp/bregner.webp" alt="" width="1344" height="536"></section>
<section class="near"><div class="txt"><h2>{e(t["near"])}</h2><p>{e(t["near_p"])}</p></div>{ph("home", t["near"])}</section>
<section class="photos"><div class="txt"><h2>{e(t["photos"])}</h2><p>{e(t["photos_p"])}</p></div><div class="wall">{pics}</div></section>
<section class="exam"><h2>{e(t["exam"])}</h2><ul class="nums n{len(t["nums"])}">{nums}</ul><p>{e(t["exam_p"])}</p></section>
<section class="why">{ph("why", t["why"])}<div class="txt"><h2>{e(t["why"])}</h2><p>{e(t["why_p"])}</p></div><img class="bk" src="/assets/jp/b-kikkert.webp" alt="" loading="lazy"></section>
{links}<section class="qa">{qa}</section>
<section class="end"><div class="wood" aria-hidden="true"></div><div class="in"><img class="ic" src="/assets/jp/icon.webp" width="512" height="512" alt=""><h2>{e(t["end"])}</h2><a class="big" href="{st}">{e(t["store"])}</a><p>{e(t["need"])}</p></div><img class="bj2" src="/assets/jp/b-jubel.webp" alt="" loading="lazy"><img class="fern" src="/assets/jp/bregner.webp" alt="" loading="lazy" width="1344" height="536"></section>
</main>
<footer><details class="cred"><summary>{e(t["cred"])}</summary><ul>{creds}</ul></details>
<nav><a href="{HOME[l]}">{e(t["apps"])}</a><a href="{WB[l]}">Wakebird</a><a href="/privacy/jagtproven.html">{e(t["privacy"])}</a><a href="{sup(l)}">{e(t["support"])}</a><span>© 2027 Webspind</span></nav></footer>
<script type="application/json" id="d">{json.dumps(data, ensure_ascii=False, separators=(",", ":"))}</script>'''
    ld = '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": JPN[l], "operatingSystem": "iOS", "applicationCategory": "EducationalApplication", "url": SITE + JP[l], "installUrl": st}, ensure_ascii=False) + "</script>\n"
    write(JP[l], doc(l, JP[l], t["title"], t["desc"], "jagt", "jagt", body, JP, "#0B2218", "/assets/jp/og.jpg", ld, '<link rel="preload" href="/assets/f/jakarta-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>'))

if __name__ == "__main__":
    for l in T: build(l); print(JP[l])
    if "billeder" in sys.argv:
        os.makedirs(OUT + "/a", exist_ok=True); os.makedirs(OUT + "/s", exist_ok=True)
        ST = "/Volumes/Kingston/WebSpindBuild/v2-29dec/jagtproven-store/"
        import glob; job = []
        for i in sorted(used): job.append((glob.glob(f"{R}Assets.xcassets/**/species_{i}.imageset/*.jpg", recursive=True)[0], f"{OUT}/a/{i}.webp", 1000, 80))
        for b in ("jubel", "kikkert", "klar", "kort", "peger"): job.append((ST + f"skov/b-{b}.png", f"{OUT}/b-{b}.webp", 0, 86))
        job += [(ST + "skov/bregner.png", OUT + "/bregner.webp", 0, 84), (ST + "skov/hjem-1.jpg", OUT + "/skov.webp", 0, 84), (ST + "skov/skov-2.jpg", OUT + "/skov-m.webp", 0, 82),
                (R + "Assets.xcassets/AppIcon.appiconset/icon_1024.png", OUT + "/icon.webp", 512, 90), (R + "Assets.xcassets/AppIcon.appiconset/icon_1024.png", ROOT + "/assets/apps/icons/jagtproven.webp", 192, 86)]
        for l, c in CAP.items(): job += [(ST + f"captures/{c}/02-hjem.png", f"{OUT}/s/home-{l}.webp", 640, 82), (ST + f"captures/{c}/05-forklaring.png", f"{OUT}/s/why-{l}.webp", 640, 82)]
        for a, b, w, q in job: subprocess.run(["cwebp", "-quiet", "-q", str(q)] + (["-resize", str(w), "0"] if w else []) + [a, "-o", b], check=True)
        print(len(job), "pictures")
