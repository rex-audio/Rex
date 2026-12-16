#!/usr/bin/env python3
"""Builds rex-all-in-one.html: every self-contained instrument page in one file, no menu, no other files needed."""
import json, re, sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PAGES = [
 ("chordseq.html", "ChordSeq", "Chord sequencer with presets"),
 ("rex-keys-progression.html", "Rex Keys", "Four-part chord progression, electric piano"),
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

import re as _re
def _n(x):
    m = _re.match(r"([A-G])(#?)(-?\d+)\s*([+-]\d+)?$", x.strip())
    pc = {"C":0,"D":2,"E":4,"F":5,"G":7,"A":9,"B":11}[m.group(1)] + (1 if m.group(2) else 0)
    return 12 * (int(m.group(3)) + 1) + pc + (int(m.group(4)) / 100 if m.group(4) else 0)
def keys(*parts): return [[_n(x) for x in p.split(",")] for p in parts]
OWN, STAND = "own instrument", "stand-in sound (Rex Keys piano)"
TOUR = [
 # (title, screenshot time, page, how it is loaded, status)
 dict(t="A Minor 1 4 \u266d3 2", s="13:28 ChordSeq web", page="chordseq.html", name="A Minor 1 4 \u266d3 2", st=OWN),
 dict(t="A Minor i \u266dVI \u266dIII \u266dVII", s="15:21 plugin.html roll", page="chordseq.html", name="A Minor i \u266dVI \u266dIII \u266dVII", st=OWN),
 dict(t="E Minor Sevens, Bass Root", s="16:49 ChordSeq", page="chordseq.html", name="E Minor Sevens, Bass Root", st=OWN),
 dict(t="E Minor Ninths, Equal To Just", s="16:52 ChordSeq", page="chordseq.html", name="E Minor Ninths, Equal To Just", st=OWN),
 dict(t="E Minor Ninths, Just Then Equal", s="17:16 ChordSeq", page="chordseq.html", name="E Minor Ninths, Just Then Equal", st=OWN),
 dict(t="E Minor 5 \u266d3 \u266d6 \u266d3 Arp", s="16:04 ChordSeq", page="chordseq.html", name="E Minor 5 \u266d3 \u266d6 \u266d3 Arp", st=OWN),
 dict(t="G C D B \u00b7 1 5 2 2 (undertones)", s="12:00 Harmonic Grid", page="harmonic-grid.html", name="G C D B \u00b7 1 5 2 2", st=OWN),
 dict(t="Microtones C 21/20, E 19/15, D\u266d 16/15", s="21:22 Chord Pads", page="harmonic-tuner-pads.html", name="Microtones: C 21/20, E 19/15, D\u266d 16/15", st=OWN),
 dict(t="Gm11 \u00b7 4 1 5 1 (circle)", s="02:15 / 02:31 Chord Seq Circle", page="harmonic-circle.html", name="Gm11 \u00b7 4 1 5 1", st=OWN),
 dict(t="Gm11 \u00b7 4 \u266d7 1 1 (circle)", s="02:16 Chord Seq Circle", page="harmonic-circle.html", name="Gm11 \u00b7 4 \u266d7 1 1", st=OWN),
 dict(t="Undertones \u00f72 \u00f75 of C, \u00f72 \u00f73 of G \u00b7 2 1 5 5", s="12:30 Harmonic Keyboard", page="harmonic-grid.html", name="Undertones \u00f72 \u00f75 of C, \u00f72 \u00f73 of G \u00b7 2 1 5 5", st=OWN),
 dict(t="Wood tuner chord, G: E \u00d75 C C \u00f73 G \u00f74", s="18:12 Wood Tuner", page="harmonic-tuner-wood.html", name="G: E \u00d75, C, C \u00f73, G \u00f74 (with C, D, E)", st=OWN),
 dict(t="rex-keys-lite roll, 90 BPM", s="22:16 rex-keys-lite", page="rex-keys-progression.html", bpm=90, st=OWN,
      blocks=keys("E3,A3,C4,G4,B4","G3,B3,D4,A4,D5","F3,A3,C4,E4,C5","D3,F3,B3,F4,A4")),
 dict(t="rex-keys-lite roll, 115 BPM", s="01:46 rex-keys-lite", page="rex-keys-progression.html", bpm=115, st=OWN,
      blocks=keys("C3,E3,A3,B3,E4,G4","B2,D3,G3,A3,F4,A4","E3,G3,B3,D4,A4,C5","C3,E3,B3,D4,G4,B4")),
 dict(t="Harmonic roll 8-fold (approximate)", s="14:17 rex-keys-harmonic-roll-8-fold", page="rex-keys-progression.html", bpm=130, st=STAND + ", first note line of each part only",
      blocks=keys("C3,G5 +2,E6 -14","F2 -2,G5 +2,G6 +2","C1,G#1 +14,C3","F1 -2,F2 -2,C4")),
 dict(t="Wooden keyboard I IV V VI in C", s="00:14 tall wooden keyboard", page="rex-keys-progression.html", bpm=96, st=STAND,
      blocks=keys("C4,E4,G4","F4,A4,C5","G4,B4,D5","A4,C5,E5")),
 dict(t="DAW Harmonic Pads, C F D\u266d D", s="21:39 Rex DAW chain", page="rex-keys-progression.html", bpm=120, st=STAND,
      blocks=keys("C4,F4,C#4,D4","C4,F4,C#4,D4","C4,F4,C#4,D4","C4,F4,C#4,D4")),
]
for x in TOUR: x["t"] = x["t"]; 
nav = open("nav.js").read()
fit = re.search(r"/\* On a phone.*?\}\)\(\);", nav, re.S).group(0)
ACS = """<script>(function(){var A=window.AudioContext||window.webkitAudioContext;if(!A)return;var pc=null,bus=null;
function get(){try{if(parent&&parent.ra){var c=parent.ra();if(c)return c}}catch(x){}return null}
function rs(){try{if(pc&&pc.state!=="running")pc.resume();if(bus&&pc)bus.connect(pc.destination)}catch(x){}}
function N(){var c=get();if(!c)return new (Function.prototype.bind.apply(A,[null].concat([].slice.call(arguments))))();
 if(!bus||pc!==c){pc=c;bus=c.createGain();bus.connect(c.destination);window.__bus=bus}
 var px=new Proxy(c,{get:function(t,k){if(k==="destination")return bus;var v=t[k];return typeof v==="function"?v.bind(t):v},set:function(t,k,v){t[k]=v;return true}});window.__acs=[px];return px}
N.prototype=A.prototype;window.AudioContext=N;window.webkitAudioContext=N;
addEventListener("message",function(e){var d=e.data;if(!d||!d.rexTour)return;if(d.stop){try{if(bus)bus.disconnect()}catch(x){}}else rs()},true);
addEventListener("pointerdown",function(){try{if(parent.ra)parent.ra()}catch(x){}rs()},true);addEventListener("keydown",rs,true);
addEventListener("pagehide",function(){try{if(bus)bus.disconnect()}catch(x){}})})();</script>"""
HIDE = "<style>.top, footer { display:none !important; }</style>"
LINK = """<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";var m=h.split("#")[0];if(!m||/^(https?:|mailto:)/.test(m))return;e.preventDefault();parent.postMessage({rexGo:m},"*");},true);</script>"""
HOOKS = {
 "chordseq.html": 'if(seqOn)seqAudition();var i=SEQ_PRESETS.findIndex(function(p){return p.n===d.name});if(i>=0){loadPreset(i);if(d.play)seqAudition();}parent.postMessage({rexNotes:{idx:d.idx,bars:Array.from({length:SEQ_BARS},function(_,b){return heardAll({m:ROOT(),l:16,v:.8},seqState(b)).map(function(x){return x.m+(x.c||0)/100})})}},"*");',
 "harmonic-grid.html": 'var i=PRESETS.findIndex(function(p){return p.n===d.name});if(i>=0){if(playing)togglePlay();loadPreset(i);if(d.play)togglePlay();}parent.postMessage({rexNotes:{idx:d.idx,bars:lane.map(function(_,b){var c=heard(b);if(!c)return [];var ps=voiceTones(place(c,{oct:SET.oct+(octRow[b]||0)}),voiRow[b]||0);return events(ps).map(function(x){return x.m+(x.c||0)/100})})}},"*");',
 "harmonic-circle.html": 'var i=PRESETS.findIndex(function(p){return p.n===d.name});if(i>=0){if(playing)togglePlay();loadPreset(i);if(d.play)togglePlay();}parent.postMessage({rexNotes:{idx:d.idx,bars:lane.map(function(_,b){var c=heard(b);if(!c)return [];var ps=voiceTones(place(c,{oct:SET.oct+(octRow[b]||0)}),voiRow[b]||0);return events(ps).map(function(x){return x.m+(x.c||0)/100})})}},"*");',
 "harmonic-tuner-wood.html": 'var i=EX.findIndex(function(p){return p[0]===d.name});if(i>=0){loadPre(i);if(d.play){clearInterval(window._rt);hear();window._rt=setInterval(hear,2600);}}var nmz=["C","D\\u266d","D","E\\u266d","E","F","F\\u266f","G","A\\u266d","A","B\\u266d","B"];var ps=[];S.sel.forEach(function(ks,c){ks.forEach(function(k){ps.push(pitchOf(c,k))})});ps.sort(function(a,b){return a-b});parent.postMessage({rexNotes:{idx:d.idx,bars:[ps,ps,ps,ps]}},"*");',
 "harmonic-tuner-pads.html": 'var sl=document.getElementById("presetSel");for(var k=0;k<sl.options.length;k++){if(sl.options[k].textContent===d.name){sl.value=sl.options[k].value;sl.onchange({target:sl});if(d.play){clearInterval(window._rt);hear();window._rt=setInterval(hear,2600);}}}parent.postMessage({rexNotes:{idx:d.idx,bars:[chordMidis(true),chordMidis(true),chordMidis(true),chordMidis(true)]}},"*");',
}
STOPS = {"chordseq.html": "if(seqOn)seqAudition();", "harmonic-grid.html": "if(playing)togglePlay();", "harmonic-circle.html": "if(playing)togglePlay();", "harmonic-tuner-pads.html": "clearInterval(window._rt);", "harmonic-tuner-wood.html": "clearInterval(window._rt);"}
pages = {}
for f, name, desc in PAGES:
    h = open(f).read()
    h, n = re.subn(r'<script[^>]*src="nav\.js"[^>]*></script>', lambda m: "<script>" + fit + "</script>", h)
    h = h.replace("</head>", HIDE + "</head>", 1) if "</head>" in h else HIDE + h
    h = re.sub(r"<head[^>]*>", lambda m: m.group(0) + ACS, h, count=1) if re.search(r"<head[^>]*>", h) else ACS + h
    h = h.replace("</body>", LINK + "</body>", 1) if "</body>" in h else h + LINK
    if f in HOOKS:
        hook = '<script>addEventListener("message",function(e){var d=e.data;if(!d||!d.rexTour||d.blocks)return;try{if(d.stop){' + STOPS.get(f, '') + 'return;}' + HOOKS[f] + '}catch(x){console.error(x)}});</script>'
        h = h.replace("</body>", hook + "</body>", 1)
    pages[f] = h
data = json.dumps(pages).replace("</", "<\\/")
tourj = json.dumps(TOUR)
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
#tp{position:fixed;top:46px;left:0;right:0;max-height:55%;overflow:auto;background:#0d141b;border-bottom:1px solid #1f2e3b;z-index:3;display:none;padding:6px 10px}
#tp.open{display:block}#tp .tc{display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap}
#tp .it{padding:7px 9px;border-radius:8px;border:1px solid #1f2e3b;margin:4px 0;font-size:13px;cursor:pointer}#tp .it.on{border-color:#e0b84a;background:#18222b}#tp .it small{color:#7a90a3;display:block}
#rp{position:fixed;top:46px;left:0;right:0;bottom:62px;background:#0b1117;z-index:4;display:none;flex-direction:column}
#rp.open{display:flex}#rt{display:flex;gap:6px;align-items:center;padding:6px 8px;flex-wrap:wrap;background:#0d141b;border-bottom:1px solid #1f2e3b}
#rt button{background:#14202b;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:7px;padding:5px 10px;font-size:13px;min-width:30px}#rt .seg{display:flex}#rt .seg button{border-radius:0}#rt .seg button:first-child{border-radius:7px 0 0 7px}#rt .seg button:last-child{border-radius:0 7px 7px 0;border-left:0}#rt .seg button.on{background:#e4e9ec;color:#0b1117}
#rt small{color:#7a90a3;font-size:11px}#rr{margin-left:auto;font-size:12px;color:#ffe9a8;min-width:90px;text-align:right}
#rl{display:flex;gap:10px;flex-wrap:wrap;padding:3px 10px;font-size:11px;color:#7a90a3;background:#0d141b;border-bottom:1px solid #1f2e3b}#rl i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}
#rw{flex:1;overflow:auto;position:relative;-webkit-overflow-scrolling:touch}#rin{display:grid;grid-template-columns:var(--kw) auto;grid-template-rows:var(--hh) auto;width:max-content}
#rin canvas{display:block}#rcw{position:relative}#rph{position:absolute;top:0;width:2px;background:#ffe9a8;box-shadow:0 0 6px #ffe9a8;pointer-events:none;display:none}#re{display:flex;gap:6px;align-items:center;padding:5px 8px;flex-wrap:wrap;background:#0d141b;border-bottom:1px solid #1f2e3b;font-size:12px;color:#9fb3c4}#re button,#re select{background:#14202b;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:7px;padding:5px 9px;font-size:13px}#rbadge{font-size:12px;color:#ffe9a8;font-weight:700}#re button:disabled{opacity:.4}#re button.on{background:#e4e9ec;color:#0b1117}#re input{width:54px;background:#0b1117;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:6px;padding:4px;font-size:13px}#rcorner{position:sticky;top:0;left:0;z-index:3}#rhd{position:sticky;top:0;z-index:2;cursor:pointer}#rk{position:sticky;left:0;z-index:2;cursor:pointer}#rc{cursor:crosshair}
#tr{position:fixed;left:0;right:0;bottom:0;height:62px;background:#0d141b;border-top:1px solid #1f2e3b;z-index:6;display:flex;align-items:center;gap:10px;padding:0 10px;box-sizing:border-box}
#tr button{background:#14202b;color:#dbe6ee;border:1px solid #2a3b4a;border-radius:50%;width:44px;height:44px;font-size:17px;flex:none}#tr #trp{width:52px;height:52px;background:#e4e9ec;color:#0b1117;font-size:20px}
#trt{min-width:0;font-size:13px;line-height:1.25}#trt b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#trt small{color:#7a90a3;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#f{position:fixed;top:46px;left:0;right:0;bottom:62px;width:100%;height:calc(100% - 108px);border:0;background:#0b1117}
</style></head><body>
<div id="bar"><small>Rex Audio</small><button id="pv" aria-label="Previous">&#8249;</button><select id="sel" aria-label="Instrument"></select><button id="nx" aria-label="Next">&#8250;</button><button id="tb">Tour</button><button id="rb">Roll</button></div>
<div id="tp"><div class="tc"><button id="tpv">&#9664; Prev</button><button id="tnx">Next &#9654;</button><label><input type="checkbox" id="auto"> Auto, every <input id="sec" type="number" value="20" min="6" max="120" style="width:52px"> s</label></div><div id="tl"></div></div>
<div id="rp"><div id="rt"><span class="seg" id="rv"><button data-v="one" class="on">One</button><button data-v="all">All</button></span><span class="seg" id="rzx"><button data-d="-">&#8211;</button><button data-d="+">+</button></span><small>wide</small><span class="seg" id="rzy"><button data-d="-">&#8211;</button><button data-d="+">+</button></span><small>tall</small><button id="rfit">Fit</button><span id="rr"></span></div><div id="re"><span id="rbadge"></span><label>BPM <input id="rbpm" type="number" value="100" min="30" max="300"></label><button id="rou" title="Whole progression up an octave">Oct &#9650;</button><button id="rod" title="Whole progression down an octave">Oct &#9660;</button><button id="rund">Undo</button><button id="rdel">Delete</button><button id="rera">Eraser</button><button id="rrst" title="Back to the original preset">Reset</button><select id="rsn"><option value="1">Snap: beat</option><option value="0.5">Snap: 1/2</option><option value="0.25">Snap: 1/4</option></select></div><div id="rl"></div><div id="rw"><div id="rin"><canvas id="rcorner"></canvas><canvas id="rhd"></canvas><canvas id="rk"></canvas><div id="rcw"><canvas id="rc"></canvas><div id="rph"></div></div></div></div></div>
<iframe id="f" title="Instrument" allow="autoplay; midi"></iframe>
<div id="tr"><button id="trv" aria-label="Previous progression">&#9664;</button><button id="trp" aria-label="Play or stop">&#9654;</button><button id="trn" aria-label="Next progression">&#9654;&#8739;</button><div id="trt"></div></div>
<script type="application/json" id="pages">""" + data + """</script>
<script>
var PAGES=JSON.parse(document.getElementById("pages").textContent),META=""" + meta + """;
var sel=document.getElementById("sel"),fr=document.getElementById("f"),cur=0;
META.forEach(function(m,i){var o=document.createElement("option");o.value=i;o.textContent=m[1]+" \\u2014 "+m[2];sel.appendChild(o);});
fr.addEventListener("load",function(){fr.dataset.ready="1"});
function go(i){cur=(i+META.length)%META.length;sel.value=cur;fr.dataset.ready="";fr.srcdoc=PAGES[META[cur][0]];try{location.hash=META[cur][0].replace(".html","")}catch(e){}}
sel.onchange=function(){go(+sel.value)};
document.getElementById("pv").onclick=function(){go(cur-1)};
document.getElementById("nx").onclick=function(){go(cur+1)};
addEventListener("message",function(e){if(e.data&&e.data.rexGo){var k=META.findIndex(function(m){return m[0]===e.data.rexGo});if(k>=0)go(k);}});
var TOUR=""" + tourj + """,ti=-1,tmr=null,isP=false,tl=document.getElementById("tl"),tp=document.getElementById("tp"),trt=document.getElementById("trt"),trp=document.getElementById("trp");
TOUR.forEach(function(x,i){var d=document.createElement("div");d.className="it";d.innerHTML="<b>"+(i+1)+". "+x.t+"</b><small>"+x.s+" \\u00b7 "+x.st+"</small>";d.onclick=function(){tour(i,true)};tl.appendChild(d);});
function setP(v){isP=v;trp.innerHTML=v?"&#9632;":"&#9654;";}
function post(x,play){fr.contentWindow.postMessage(Object.assign({rexTour:true,play:play,idx:x.idx},x.blocks?{blocks:x.blocks,bpm:x.bpm}:{name:x.name}),"*");}
function stopAll(){if(typeof rollStop==="function")rollStop();try{fr.contentWindow.postMessage({rexTour:true,stop:true},"*")}catch(e){}setP(false);clearTimeout(tmr);}
var TK=0;function tour(i,play){if(play===undefined)play=true;try{if(play)ra()}catch(e){}rollStop();var tok=++TK;ti=(i+TOUR.length)%TOUR.length;var x=TOUR[ti];[].forEach.call(tl.children,function(c,k){c.classList.toggle("on",k===ti)});
 trt.innerHTML="<b>"+(ti+1)+"/"+TOUR.length+" \\u00b7 "+x.t+"</b><small>"+(NAME[x.page]||"")+" \\u00b7 "+x.s+" \\u00b7 "+x.st+(isEdited(ti)?" \\u00b7 EDITED":"")+"</small>";
 var k=META.findIndex(function(m){return m[0]===x.page});
 var ready=(k===cur&&fr.dataset.ready==="1");
 var ed=!!(play&&isEdited(ti)),run=function(){if(tok!==TK)return;if(ed){try{fr.contentWindow.postMessage({rexTour:true,stop:true},"*")}catch(e){}post(x,false)}else post(x,play)};if(ed)startEdit(ti);
 if(ready)run();else{fr.onload=function(){fr.onload=null;setTimeout(run,500)};go(k);}
 setP(play);clearTimeout(tmr);if(play&&document.getElementById("auto").checked)tmr=setTimeout(function(){tour(ti+1,true)},(+document.getElementById("sec").value||20)*1000);
 if(rpOpen)rollSync();}
@@ROLLJS@@
document.getElementById("tb").onclick=function(){tp.classList.toggle("open")};
document.getElementById("tnx").onclick=function(){tour(ti+1,true)};document.getElementById("tpv").onclick=function(){tour(ti-1,true)};
document.getElementById("trn").onclick=function(){tour(ti+1,true)};document.getElementById("trv").onclick=function(){tour(ti-1,true)};
trp.onclick=function(){if(isP)stopAll();else tour(ti<0?0:ti,true);};
document.getElementById("auto").onchange=function(){if(ti>=0&&isP)tour(ti,true)};
var h=(location.hash||"").slice(1),k0=META.findIndex(function(m){return m[0]===h+".html"});if(k0>=0)go(k0);else tour(0,false);setTimeout(function(){collect(function(){if(rpOpen)draw()})},2500);
</script></body></html>"""
out = out.replace("@@ROLLJS@@", open("tools/roll.js").read())
open("rex-all-in-one.html", "w").write(out)
print("wrote rex-all-in-one.html", len(out) // 1024, "KB")
