"""What the new pages change elsewhere: one redirect, one count and the sitemap. Safe to run again."""
import glob, re
from faelles import *
p = ROOT + "/en/jagtproven/index.html"
open(p, "w").write(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>DSC1 Practice Test and Jagtprøven</title>
<meta name="robots" content="noindex"><link rel="canonical" href="{SITE}{JP["en"]}"><meta http-equiv="refresh" content="0; url={JP["en"]}">
<style>body{{margin:0;background:#0B2218;color:#fff;font:600 20px/1.5 system-ui,sans-serif}}p{{padding:32px 24px;margin:0}}a{{color:#8BDD80}}</style></head>
<body><p>The hunting exam apps: <a href="{JP["en"]}">DSC1 in English</a>, <a href="{JP["da"]}">Jagtprøven in Danish</a></p></body></html>
''')
for f in ("jagtproeve-quiz", "jagttider-i-dag"):
    f = f"{ROOT}/{f}/index.html"; s = open(f).read(); open(f, "w").write(s.replace("522 spørgsmål", "521 spørgsmål"))
f = ROOT + "/sitemap.xml"; s = open(f).read()
u = set(re.findall("<loc>(.*?)</loc>", s)) - {SITE + "/en/jagtproven/"}
u |= {SITE + x for d in (HOME, WB, JP) for x in d.values()}
open(f, "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{x}</loc></url>\n" for x in sorted(u)) + "</urlset>\n")
