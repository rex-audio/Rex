#!/usr/bin/env python3
"""Builds rex-all-in-one.html: every self-contained instrument page in one file, no menu, no other files needed."""
import json, re, sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PAGES = [
 ("chordseq.html", "ChordSeq", "Chord sequencer with presets"),
 ("harmonic-grid.html", "Harmonic Grid", "Undertone and harmonic grid sequencer"),
 ("harmonic-circle.html", "Harmonic Circle", "Circle of fifths sequencer"),
 ("harmonic-tuner-pads.html", "Chord Pads", "Just-tuned chord pads"),
 ("harmonic-keyboard-tuner.html", "Harmonic Keyboard", "Keyboard tuner"),
 ("harmonic-tuner-wood.html", "Wood Tuner", "Harmonic tuner, wood panel"),
 ("harmonic-tuner-microtonal-layout.html", "Microtonal Layout", "Harmonic tuner, microtonal layout"),
 ("microtonal-tuner.html", "Microtonal Tuner", "Microtonal tuner"),
 ("microtonal-tuner-keyboard.html", "Microtonal Keyboard", "Microtonal tuner, keyboard row"),
 ("tunings.html", "Tunings", "Tuning systems"),
]
nav = open("nav.js").read()
fit = re.search(r"/\* On a phone.*?\}\)\(\);", nav, re.S).group(0)
HIDE = "<style>.top, footer { display:none !important; }</style>"
LINK = """<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";var m=h.split("#")[0];if(!m||/^(https?:|mailto:)/.test(m))return;e.preventDefault();parent.postMessage({rexGo:m},"*");},true);</script>"""
pages = {}
for f, name, desc in PAGES:
    h = open(f).read()
    h, n = re.subn(r'<script[^>]*src="nav\.js"[^>]*></script>', lambda m: "<script>" + fit + "</script>", h)
    h = h.replace("</head>", HIDE + "</head>", 1) if "</head>" in h else HIDE + h
    h = h.replace("</body>", LINK + "</body>", 1) if "</body>" in h else h + LINK
    pages[f] = h
data = json.dumps(pages).replace("</", "<\\/")
meta = json.dumps([[f, n, d] for f, n, d in PAGES])
out = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rex Audio instruments, all in one</title>
<style>
html,body{margin:0;height:100%;background:#0b1117;color:#dbe6ee;font-family:Arial,sans-serif}
#bar{position:fixed;top:0;left:0;right:0;height:46px;display:flex;gap:8px;align-items:center;padding:0 10px;box-sizing:border-box;background:#0d141b;border-bottom:1px solid #1f2e3b;z-index:2}
#bar select{flex:1;min-width:0;max-width:420px;background:#0b1117;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:8px;padding:8px;font-size:15px}
#bar button{background:#14202b;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:8px;padding:8px 12px;font-size:15px}
#bar small{color:#7a90a3;font-size:11px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}
#f{position:fixed;top:46px;left:0;right:0;bottom:0;width:100%;height:calc(100% - 46px);border:0;background:#0b1117}
</style></head><body>
<div id="bar"><small>Rex Audio</small><button id="pv" aria-label="Previous">&#8249;</button><select id="sel" aria-label="Instrument"></select><button id="nx" aria-label="Next">&#8250;</button></div>
<iframe id="f" title="Instrument" allow="autoplay; midi"></iframe>
<script type="application/json" id="pages">""" + data + """</script>
<script>
var PAGES=JSON.parse(document.getElementById("pages").textContent),META=""" + meta + """;
var sel=document.getElementById("sel"),fr=document.getElementById("f"),cur=0;
META.forEach(function(m,i){var o=document.createElement("option");o.value=i;o.textContent=m[1]+" \\u2014 "+m[2];sel.appendChild(o);});
function go(i){cur=(i+META.length)%META.length;sel.value=cur;fr.srcdoc=PAGES[META[cur][0]];try{location.hash=META[cur][0].replace(".html","")}catch(e){}}
sel.onchange=function(){go(+sel.value)};
document.getElementById("pv").onclick=function(){go(cur-1)};
document.getElementById("nx").onclick=function(){go(cur+1)};
addEventListener("message",function(e){if(e.data&&e.data.rexGo){var k=META.findIndex(function(m){return m[0]===e.data.rexGo});if(k>=0)go(k);}});
var h=(location.hash||"").slice(1),k0=META.findIndex(function(m){return m[0]===h+".html"});go(k0>=0?k0:0);
</script></body></html>"""
open("rex-all-in-one.html", "w").write(out)
print("wrote rex-all-in-one.html", len(out) // 1024, "KB")
