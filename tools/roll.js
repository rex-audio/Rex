var COL={"chordseq.html":"#5aa9ff","harmonic-grid.html":"#4ad07a","harmonic-tuner-pads.html":"#f0a050","harmonic-circle.html":"#38d6d0","harmonic-tuner-wood.html":"#e8d04a","rex-keys-progression.html":"#c58cff"},NOTES={},NAME={"chordseq.html":"ChordSeq","harmonic-grid.html":"Harmonic Grid","harmonic-tuner-pads.html":"Chord Pads","harmonic-circle.html":"Harmonic Circle","harmonic-tuner-wood.html":"Wood Tuner","rex-keys-progression.html":"Rex Keys"};
TOUR.forEach(function(x,i){x.idx=i;if(x.blocks)NOTES[i]=x.blocks;});
addEventListener("message",function(e){var n=e.data&&e.data.rexNotes;if(n&&n.idx!=null){NOTES[n.idx]=n.bars;if(rpOpen)draw();}});
function collect(done){var pend=TOUR.filter(function(x){return !NOTES[x.idx]});if(!pend.length)return done();
 var pages=[];pend.forEach(function(x){if(pages.indexOf(x.page)<0)pages.push(x.page)});
 (function nextPage(){var pg=pages.shift();if(!pg)return done();var hf=document.createElement("iframe");hf.style.display="none";document.body.appendChild(hf);
  hf.onload=function(){var items=pend.filter(function(x){return x.page===pg});(function nx(){var it=items.shift();if(!it){hf.remove();return nextPage();}
   hf.contentWindow.postMessage({rexTour:true,play:false,name:it.name,idx:it.idx},"*");var w=0;(function wait(){if(NOTES[it.idx]||w++>60)return nx();setTimeout(wait,100)})();})();};
  hf.srcdoc=PAGES[pg];})();}

/* ---------- the piano roll (editable) ---------- */
var rpOpen=false,rp=document.getElementById("rp"),RV="one",ZX=1,ZY=1,hover=null,flash=null,HIT=[],BARHIT=[],G={},ED={},UNDO=[],SEL=null,TOOL="pen",SNAP=1,LL=4,RNG={},drag=null,RP=null,RM=null,BPMS={};
try{var _s=JSON.parse(localStorage.getItem("rexRollEditsV1")||"null");if(_s)Object.keys(_s).forEach(function(k){ED[k]=_s[k]})}catch(e){}
var PCN=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],BLK=[1,3,6,8,10],BEATS=16;
function pcOf(m){return((Math.round(m)%12)+12)%12}
function nn(m){var r=Math.round(m);return PCN[pcOf(r)]+(Math.floor(r/12)-1)}
function cents(m){return Math.round((m-Math.round(m))*100)}
function nlabel(m){var c=cents(m);return nn(m)+(c?(c>0?"+":"")+c+"¢":"")}
var CT=[["",[0,4,7]],["m",[0,3,7]],["dim",[0,3,6]],["aug",[0,4,8]],["sus2",[0,2,7]],["sus4",[0,5,7]],["5",[0,7]],["6",[0,4,7,9]],["m6",[0,3,7,9]],["7",[0,4,7,10]],["maj7",[0,4,7,11]],["m7",[0,3,7,10]],["m♭5",[0,3,6,10]],["dim7",[0,3,6,9]],["mMaj7",[0,3,7,11]],["add9",[0,4,7,2]],["madd9",[0,3,7,2]],["6/9",[0,4,7,9,2]],["9",[0,4,7,10,2]],["maj9",[0,4,7,11,2]],["m9",[0,3,7,10,2]],["11",[0,4,7,10,2,5]],["m11",[0,3,7,10,2,5]]];
function chordName(ms){if(!ms||!ms.length)return"";var pcs={},bass=1e9;ms.forEach(function(m){pcs[pcOf(m)]=1;bass=Math.min(bass,Math.round(m))});var keys=Object.keys(pcs).map(Number),bpc=pcOf(bass),best=null,bs=-1e9;
 if(keys.length===1)return PCN[keys[0]];
 keys.forEach(function(r){CT.forEach(function(t){var iv=t[1],miss=0,extra=0;iv.forEach(function(i,k){if(!pcs[(r+i)%12]&&!(i===7&&iv.length>=4))miss++});if(miss)return;keys.forEach(function(p){if(iv.indexOf(((p-r)%12+12)%12)<0)extra++});
  var s=iv.length-2.2*extra+(r===bpc?1.6:0)+(t[0]===""||t[0]==="m"?.3:0);if(s>bs){bs=s;best=[r,t[0]]}})});
 if(!best||bs<=0)return PCN[bpc]+"?";return PCN[best[0]]+best[1]+(best[0]!==bpc?"/"+PCN[bpc]:"");}
/* a small sound played in this page: soft electric-piano-ish tone. Everything goes through one master so Stop can silence it. */
var RA=null;function ra(){if(!RA){try{RA=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(RA&&RA.state==="suspended")RA.resume();return RA}
function rmaster(){var a=ra();if(!a)return null;if(!RM){RM=a.createGain();RM.connect(a.destination)}return RM}
function tone(m,when,dur){var a=ra(),M=rmaster();if(!a)return;var t=a.currentTime+(when||0)+.005,f=440*Math.pow(2,(m-69)/12),g=a.createGain();dur=dur||1.1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);g.connect(M);
 [[1,"sine",1],[2,"sine",.28],[4,"triangle",.07]].forEach(function(p){var o=a.createOscillator(),gg=a.createGain();o.type=p[1];o.frequency.value=f*p[0];gg.gain.value=p[2];o.connect(gg);gg.connect(g);o.start(t);o.stop(t+dur+.05)})}
function chordAud(ms){ms.slice().sort(function(a,b){return a-b}).forEach(function(m,i){tone(m,i*.018,1.4)})}

/* the notes of each progression as an editable list: m = midi (cents as a fraction), s = start in beats, l = length in beats (16 beats = 4 bars) */
function eds(idx){if(!NOTES[idx])return null;if(!ED[idx]){var a=[];NOTES[idx].forEach(function(ms,b){ms.forEach(function(m){a.push({m:m,s:b*4,l:4})})});ED[idx]=a}return ED[idx]}
function barMs(idx,b){var a=eds(idx);if(!a)return null;return a.filter(function(n){return n.s<(b+1)*4-1e-6&&n.s+n.l>b*4+1e-6}).map(function(n){return n.m})}
function bounds(items){var lo=127,hi=0;items.forEach(function(x){var a=eds(x.idx);if(!a)return;a.forEach(function(n){lo=Math.min(lo,n.m);hi=Math.max(hi,n.m)})});if(lo>hi){lo=55;hi=79}return[Math.floor(lo),Math.ceil(hi)]}
function sig(a){return JSON.stringify(a.map(function(n){return[n.m,n.s,n.l]}).sort())}
function origSig(idx){var a=[];(NOTES[idx]||[]).forEach(function(ms,b){ms.forEach(function(m){a.push({m:m,s:b*4,l:4})})});return sig(a)}
function isEdited(idx){var a=ED[idx];if(!a)return false;if(!NOTES[idx])return true;return sig(a)!==origSig(idx)}
function save(){try{var o={};Object.keys(ED).forEach(function(k){if(ED[k]&&isEdited(+k))o[k]=ED[k]});localStorage.setItem("rexRollEditsV1",JSON.stringify(o))}catch(e){}}
function changed(){save();var ed=isEdited(ti);if(ed&&isP&&!RP){try{fr.contentWindow.postMessage({rexTour:true,stop:true},"*")}catch(e){}startEdit(ti)}else if(!ed&&RP){rollStop();if(isP)tour(ti,true)}upd()}
function pushUndo(){var a=eds(ti);if(!a)return;UNDO.push({idx:ti,a:JSON.stringify(a)});if(UNDO.length>80)UNDO.shift();upd()}
function upd(){var u=document.getElementById("rund"),d=document.getElementById("rdel");if(u)u.disabled=!UNDO.length;if(d)d.disabled=!(SEL&&SEL.n);var e=document.getElementById("rera");if(e)e.className=TOOL==="erase"?"on":"";var bd=document.getElementById("rbadge");if(bd)bd.textContent=isEdited(ti)?"\u270e edited \u2014 \u25b6 plays your version":"original preset"}

function draw(){
 var wrap=document.getElementById("rw"),one=RV==="one",items=one?[TOUR[Math.max(ti,0)]]:TOUR.slice(),dpr=one?Math.min(window.devicePixelRatio||1,2.5):1;
 var b=bounds(items),lo=b[0]-(one?4:2),hi=b[1]+(one?4:2);
 if(one){while(hi-lo<23){lo--;if(hi-lo<23)hi++}var r0=RNG[ti];if(r0){lo=Math.min(lo,r0[0]);hi=Math.max(hi,r0[1])}RNG[ti]=[lo,hi]}
 var rows=hi-lo+1,KW=58,HH=48,availH=Math.max(160,wrap.clientHeight-HH-4),availW=Math.max(260,wrap.clientWidth-KW-2);
 var RH=one?Math.max(15,Math.min(30,Math.floor(availH/rows)))*ZY:15*ZY*.85;RH=Math.max(8,Math.round(RH));
 var BW=one?Math.max(56,Math.floor(availW/4))*ZX:84*ZX;BW=Math.max(30,Math.round(BW));
 var nbars=items.length*4,GW=nbars*BW,GH=rows*RH,beatW=BW/4;
 G={lo:lo,hi:hi,RH:RH,BW:BW,KW:KW,HH:HH,items:items,one:one};
 document.getElementById("rin").style.setProperty("--kw",KW+"px");document.getElementById("rin").style.setProperty("--hh",HH+"px");
 function setup(c,w,h){var W=Math.round(w*dpr),H=Math.round(h*dpr);if(c.width!==W||c.height!==H){c.width=W;c.height=H;c.style.width=w+"px";c.style.height=h+"px"}var g=c.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);return g}
 var gk=setup(document.getElementById("rk"),KW,GH),gh=setup(document.getElementById("rhd"),GW,HH),gc=setup(document.getElementById("rcorner"),KW,HH),gg=setup(document.getElementById("rc"),GW,GH);
 document.getElementById("rc").style.touchAction=one?"none":"auto";document.getElementById("re").style.display=one?"flex":"none";
 var curIdx=ti,m,y,pc,bk;
 for(m=lo;m<=hi;m++){y=(hi-m)*RH;pc=pcOf(m);bk=BLK.indexOf(pc)>=0;gg.fillStyle=bk?"#0c141b":"#111c26";gg.fillRect(0,y,GW,RH);
  if(pc===0){gg.fillStyle="#2f4254";gg.fillRect(0,y+RH-1,GW,1)}else if(pc===5||pc===11){gg.fillStyle="#1c2b38";gg.fillRect(0,y+RH-1,GW,1)}
  if(hover&&hover.m===m){gg.fillStyle="rgba(255,255,255,.07)";gg.fillRect(0,y,GW,RH)}}
 var sub=one&&SNAP<1?SNAP:1;for(var i=0;i<=nbars*4/sub;i++){var bt=i*sub,x=bt*beatW,bar=bt%4===0;gg.fillStyle=bar?(bt%16===0?"#4c6378":"#2c3d4d"):(bt%1===0?"#1a2733":"#131e28");gg.fillRect(Math.round(x),0,bar&&bt%16===0?2:1,GH)}
 gk.fillStyle="#0d141b";gk.fillRect(0,0,KW,GH);
 for(m=lo;m<=hi;m++){y=(hi-m)*RH;pc=pcOf(m);bk=BLK.indexOf(pc)>=0;var hot=(hover&&hover.m===m)||(flash&&flash.k&&Math.round(flash.m)===m);
  gk.fillStyle=(!bk&&hot)?"#ffe9a8":"#e9eef2";gk.fillRect(0,y,KW,RH);
  if(bk){gk.fillStyle=hot?"#8a6a1a":"#151c23";gk.fillRect(0,y+1,Math.round(KW*.64),RH-2)}
  gk.fillStyle="#9aa8b4";gk.fillRect(0,y+RH-1,KW,1);
  if(RH>=13||pc===0||pc===5){gk.font=(bk?"600 ":"700 ")+Math.max(8,Math.min(11,RH-3))+"px Arial";gk.textBaseline="middle";gk.fillStyle=bk?"#cfd9e1":(pc===0?"#0b1117":"#4f5f6c");gk.fillText(bk?PCN[pc]:nn(m),bk?4:KW-gk.measureText(nn(m)).width-5,y+RH/2+.5)}}
 gk.fillStyle="#2a3b4a";gk.fillRect(KW-1,0,1,GH);
 gh.fillStyle="#0d141b";gh.fillRect(0,0,GW,HH);BARHIT=[];
 items.forEach(function(it,k){var x0=k*4*BW,col=COL[it.page]||"#ccc",on=it.idx===curIdx,ed=eds(it.idx);
  gh.fillStyle=col;gh.globalAlpha=on?1:.55;gh.fillRect(x0,0,4*BW,22);gh.globalAlpha=1;gh.fillStyle="#0b1117";gh.font="700 12px Arial";gh.textBaseline="middle";
  gh.save();gh.beginPath();gh.rect(x0+4,0,4*BW-8,22);gh.clip();gh.fillText("▶ "+(it.idx+1)+". "+it.t+"  ·  "+(NAME[it.page]||""),x0+7,11.5);gh.restore();
  BARHIT.push({kind:"prog",x0:x0,x1:x0+4*BW,y0:0,y1:22,idx:it.idx});
  for(var bi=0;bi<4;bi++){var bx=x0+bi*BW,ms=barMs(it.idx,bi),ch=ms&&ms.length?chordName(ms):"";
   gh.fillStyle=on?"#14202b":"#0d141b";gh.fillRect(bx,22,BW,HH-22);gh.fillStyle="#2c3d4d";gh.fillRect(bx,22,1,HH-22);
   gh.fillStyle="#7a90a3";gh.font="600 10px Arial";gh.fillText(String(bi+1),bx+5,35);gh.fillStyle=on?"#ffffff":"#b9c8d4";gh.font="700 "+(BW>=70?14:12)+"px Arial";gh.fillText(ms?(ms.length?(ch||"–"):"rest"):"…",bx+18,35.5);
   BARHIT.push({kind:"bar",x0:bx,x1:bx+BW,y0:22,y1:HH,idx:it.idx,bar:bi})}
  gh.fillStyle="#4c6378";gh.fillRect(x0,0,2,HH)});
 gh.fillStyle="#2a3b4a";gh.fillRect(0,HH-1,GW,1);
 gc.fillStyle="#0d141b";gc.fillRect(0,0,KW,HH);gc.fillStyle="#7a90a3";gc.font="600 10px Arial";gc.textBaseline="middle";gc.fillText("bar · chord",5,35);gc.fillStyle="#2a3b4a";gc.fillRect(KW-1,0,1,HH);gc.fillRect(0,HH-1,KW,1);
 HIT=[];
 items.forEach(function(it,k){var a=eds(it.idx),x0=k*4*BW,col=COL[it.page]||"#ccc",on=it.idx===curIdx;
  if(!a){gg.fillStyle="#7a90a3";gg.font="13px Arial";gg.textBaseline="middle";gg.fillText("reading the notes…",x0+12,GH/2);return}
  if(on&&!one){gg.fillStyle="rgba(224,184,74,.08)";gg.fillRect(x0,0,4*BW,GH)}
  a.forEach(function(n){var m0=Math.round(n.m);if(m0<lo||m0>hi)return;var x=x0+n.s*beatW+2,w=n.l*beatW-4,y=(hi-m0)*RH+1,h=RH-2,rd=Math.min(4,h/2.5);
   var isF=flash&&flash.n===n,isS=SEL&&SEL.n===n,isH=hover&&hover.note===n;
   gg.globalAlpha=on||one?1:.62;var gr=gg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,col);gr.addColorStop(1,shade(col,-.28));gg.fillStyle=gr;rr(gg,x,y,w,h,rd);gg.fill();
   gg.strokeStyle=isF||isS?"#ffffff":(isH?"#ffe9a8":"rgba(0,0,0,.5)");gg.lineWidth=isF||isS?2:1;rr(gg,x+.5,y+.5,w-1,h-1,rd);gg.stroke();
   gg.fillStyle="rgba(255,255,255,.28)";gg.fillRect(x+2,y+1,w-4,1);
   if(one&&w>24){gg.fillStyle="rgba(0,0,0,.28)";gg.fillRect(x+w-5,y+3,2,h-6)}
   gg.globalAlpha=1;
   if(h>=10&&w>=26){gg.font="700 "+Math.max(8,Math.min(13,h-3))+"px Arial";gg.textBaseline="middle";gg.fillStyle="#0b1117";var lab=nlabel(n.m);if(gg.measureText(lab).width>w-14)lab=nn(n.m);gg.fillText(lab,x+5,y+h/2+.5)}
   HIT.push({x:x,y:y,w:w,h:h,m:n.m,idx:it.idx,n:n,k:k})})});
 if(!one){var ci=items.findIndex(function(x){return x.idx===curIdx});if(ci>=0){gg.strokeStyle="#e0b84a";gg.lineWidth=2;gg.strokeRect(ci*4*BW+1,1,4*BW-2,GH-2)}}
 document.getElementById("rl").innerHTML=Object.keys(COL).map(function(k){return "<span><i style=\"background:"+COL[k]+"\"></i>"+NAME[k]+"</span>"}).join("")+"<span style=\"margin-left:auto\">"+(one?"tap empty: add · drag note: move · drag its right end: resize · double-tap: delete":"switch to One to edit")+" · chord names are estimated</span>";
 var seg=document.getElementById("rv");seg.children[0].className=one?"on":"";seg.children[1].className=one?"":"on";upd();phPos();}
function shade(hex,p){var n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;function f(v){return Math.max(0,Math.min(255,Math.round(v*(1+p))))}return"rgb("+f(r)+","+f(g)+","+f(b)+")"}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function rollSync(){if(!rpOpen)return;var x=TOUR[ti];if(!RP||RP.idx!==ti)document.getElementById("rbpm").value=bpmFor(ti);draw();var w=document.getElementById("rw");if(RV==="all"){w.scrollLeft=Math.max(0,ti*4*G.BW-40)}else{w.scrollLeft=0;if(eds(ti)){var b=bounds([x]);w.scrollTop=Math.max(0,(G.hi-b[1])*G.RH-30)}}}
function pt(e,c){var r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function hitAt(p){for(var i=HIT.length-1;i>=0;i--){var h=HIT[i];if(p.x>=h.x&&p.x<=h.x+h.w&&p.y>=h.y&&p.y<=h.y+h.h)return h}return null}
function setReadout(t){document.getElementById("rr").textContent=t||""}
function noteInfo(m){return nlabel(m)+" · "+(440*Math.pow(2,(m-69)/12)).toFixed(1)+" Hz"}
function flashNote(o){flash=o;draw();clearTimeout(flashNote.t);flashNote.t=setTimeout(function(){flash=null;if(rpOpen)draw()},380)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function delNote(n){var a=eds(ti);var k=a.indexOf(n);if(k<0)return;pushUndo();a.splice(k,1);if(SEL&&SEL.n===n)SEL=null;draw();changed()}
var gridC=document.getElementById("rc");
function canEdit(){return RV==="one"&&!!eds(ti)}
function beatOf(p){return p.x/G.BW*4}
gridC.addEventListener("pointerdown",function(e){if(RV==="one"&&!eds(ti)){setReadout("still reading this progression’s notes…");collect(function(){if(rpOpen)draw()});return}if(!canEdit()||e.button>0)return;var p=pt(e,gridC),h=hitAt(p);try{gridC.setPointerCapture(e.pointerId)}catch(x){}
 if(TOOL==="erase"){if(h)delNote(h.n);drag={mode:"erase"};return}
 if(h){SEL={idx:h.idx,n:h.n};var edge=p.x>h.x+h.w-10&&h.w>24;pushUndo();drag={mode:edge?"resize":"move",n:h.n,sx:p.x,sy:p.y,s0:h.n.s,m0:h.n.m,l0:h.n.l,moved:false};tone(h.n.m,0,1);setReadout(noteInfo(h.n.m));draw();return}
 var s=clamp(Math.floor(beatOf(p)/SNAP+1e-9)*SNAP,0,BEATS-SNAP),m=G.hi-Math.floor(p.y/G.RH);if(m<G.lo||m>G.hi)return;
 pushUndo();var n={m:m,s:s,l:Math.min(LL,BEATS-s)};eds(ti).push(n);SEL={idx:ti,n:n};drag={mode:"new",n:n};tone(m,0,1);setReadout(noteInfo(m));draw()});
gridC.addEventListener("pointermove",function(e){var p=pt(e,gridC);
 if(drag){var n=drag.n,bw=G.BW/4;
  if(drag.mode==="erase"){var h2=hitAt(p);if(h2)delNote(h2.n);return}
  if(drag.mode==="move"){var ds=Math.round((p.x-drag.sx)/bw/SNAP)*SNAP,dm=Math.round(-(p.y-drag.sy)/G.RH),ns=clamp(drag.s0+ds,0,BEATS-n.l),nm=drag.m0+dm;if(Math.round(nm)<G.lo)nm=G.lo+(drag.m0-Math.round(drag.m0));if(Math.round(nm)>G.hi)nm=G.hi+(drag.m0-Math.round(drag.m0));
   if(ns!==n.s||nm!==n.m){var pch=nm!==n.m;n.s=ns;n.m=nm;drag.moved=true;if(pch){tone(n.m,0,.8);setReadout(noteInfo(n.m))}draw()}return}
  if(drag.mode==="resize"){var nl=clamp(Math.round((drag.l0+(p.x-drag.sx)/bw)/SNAP)*SNAP,SNAP,BEATS-n.s);if(nl!==n.l){n.l=nl;drag.moved=true;draw()}return}
  if(drag.mode==="new"){var nl2=clamp(Math.ceil((beatOf(p)-n.s)/SNAP-1e-9)*SNAP,SNAP,BEATS-n.s);if(nl2!==n.l){n.l=nl2;draw()}return}return}
 var h=hitAt(p),m=G.hi-Math.floor(p.y/G.RH),nh=h?{m:m,note:h.n}:{m:m};
 if(RV==="one")gridC.style.cursor=TOOL==="erase"?"not-allowed":(h?(p.x>h.x+h.w-10&&h.w>24?"ew-resize":"grab"):"crosshair");
 if(hover&&hover.m===nh.m&&hover.note===nh.note)return;hover=nh;setReadout(h?noteInfo(h.m):nn(m));draw()});
function endDrag(){if(!drag)return;if(drag.mode==="new")LL=drag.n.l;if((drag.mode==="move"||drag.mode==="resize")&&!drag.moved)UNDO.pop();if(drag.mode==="resize"&&drag.moved)LL=drag.n.l;var did=drag.mode==="new"||drag.moved;drag=null;draw();if(did)changed()}
gridC.addEventListener("pointerup",endDrag);gridC.addEventListener("pointercancel",endDrag);
gridC.addEventListener("pointerleave",function(){if(drag)return;hover=null;setReadout("");draw()});
gridC.addEventListener("dblclick",function(e){if(!canEdit())return;var h=hitAt(pt(e,gridC));if(h){delNote(h.n)}});
gridC.addEventListener("contextmenu",function(e){if(!canEdit())return;e.preventDefault();var h=hitAt(pt(e,gridC));if(h)delNote(h.n)});
/* the overview: tap to hear and to pick a progression */
gridC.addEventListener("click",function(e){if(RV==="one")return;var p=pt(e,gridC),h=hitAt(p),k=Math.floor(p.x/(4*G.BW)),it=G.items[Math.min(k,G.items.length-1)],bar=clamp(Math.floor((p.x-k*4*G.BW)/G.BW),0,3);
 if(h){tone(h.m,0,1.2);flashNote({n:h.n,m:h.m});setReadout(noteInfo(h.m));if(it&&it.idx!==ti)selectOnly(it.idx);return}
 var ms=it&&barMs(it.idx,bar);if(ms&&ms.length){chordAud(ms);setReadout(chordName(ms)+" · bar "+(bar+1))}if(it&&it.idx!==ti)selectOnly(it.idx)});
function selectOnly(i){if(isP)stopAll();ti=(i+TOUR.length)%TOUR.length;SEL=null;tour(ti,false)}
document.getElementById("rhd").addEventListener("click",function(e){var p=pt(e,this);for(var i=0;i<BARHIT.length;i++){var b=BARHIT[i];if(p.x>=b.x0&&p.x<b.x1&&p.y>=b.y0&&p.y<b.y1){
 if(b.kind==="prog"){tour(b.idx,true)}else{var ms=barMs(b.idx,b.bar);if(ms&&ms.length){chordAud(ms);setReadout(chordName(ms)+" · bar "+(b.bar+1))}if(b.idx!==ti)selectOnly(b.idx)}return}}});
var keysC=document.getElementById("rk");
keysC.addEventListener("click",function(e){var p=pt(e,keysC),m=G.hi-Math.floor(p.y/G.RH);tone(m,0,1.3);flashNote({m:m,k:1,n:null});setReadout(nn(m)+" · "+(440*Math.pow(2,(m-69)/12)).toFixed(1)+" Hz")});
/* playing the edited notes with this page's own sound (the plugins can't play edits), with a real playhead */
function bpmFor(idx){return BPMS[idx]||(TOUR[idx]&&TOUR[idx].bpm)||100}
function bpmOf(){var v=+document.getElementById("rbpm").value;return v>20&&v<400?v:100}
function rollStop(){if(!RP)return;clearTimeout(RP.t);cancelAnimationFrame(RP.raf);RP=null;if(RM){try{RM.disconnect()}catch(e){}RM=null}phPos()}
/* plays the EDITED notes in this page's own sound, looping the four bars. The plugin presets are never changed. */
function startEdit(idx){var a=ra();if(!a||!eds(idx))return;rollStop();document.getElementById("rbpm").value=bpmFor(idx);RP={idx:idx,spb:60/bpmFor(idx),t0:a.currentTime+.08};setP(true);
 (function pass(t0){if(!RP)return;var ed=eds(RP.idx)||[],off=t0-a.currentTime;ed.forEach(function(n){tone(n.m,off+n.s*RP.spb,Math.max(.4,n.l*RP.spb))});var nt=t0+BEATS*RP.spb;RP.t=setTimeout(function(){pass(nt)},Math.max(50,(nt-a.currentTime-.25)*1000))})(RP.t0);
 (function frame(){if(!RP)return;phPos();RP.raf=requestAnimationFrame(frame)})()}
function phPos(){var ph=document.getElementById("rph");if(!ph)return;if(!RP||RV!=="one"||RP.idx!==ti||!G.BW){ph.style.display="none";return}var beats=(((RA.currentTime-RP.t0)/RP.spb)%BEATS+BEATS)%BEATS;if(RA.currentTime<RP.t0){ph.style.display="none";return}ph.style.display="block";ph.style.left=beats*G.BW/4+"px";ph.style.height=document.getElementById("rc").style.height}
document.getElementById("rbpm").onchange=function(){BPMS[ti]=bpmOf();if(RP){var i=RP.idx;startEdit(i)}};
function octShift(d){var a=eds(ti);if(!a||!a.length)return;var lo=Math.min.apply(null,a.map(function(n){return n.m})),hi=Math.max.apply(null,a.map(function(n){return n.m}));if(lo+d<12||hi+d>120){setReadout("out of range");return}pushUndo();a.forEach(function(n){n.m+=d});delete RNG[ti];var w=document.getElementById("rw");draw();var b=bounds([TOUR[ti]]);w.scrollTop=Math.max(0,(G.hi-b[1])*G.RH-30);var ms=a.filter(function(n){return n.s<1}).map(function(n){return n.m});chordAud(ms.length?ms:a.slice(0,4).map(function(n){return n.m}));setReadout("octave "+(d>0?"up":"down"));changed()}
document.getElementById("rou").onclick=function(){octShift(12)};document.getElementById("rod").onclick=function(){octShift(-12)};
document.getElementById("rund").onclick=undo;
function undo(){var u=UNDO.pop();if(!u)return;ED[u.idx]=JSON.parse(u.a);SEL=null;draw();changed()}
document.getElementById("rdel").onclick=function(){if(SEL&&SEL.n)delNote(SEL.n)};
document.getElementById("rera").onclick=function(){TOOL=TOOL==="erase"?"pen":"erase";upd()};
document.getElementById("rrst").onclick=function(){if(!ED[ti])return;pushUndo();ED[ti]=null;SEL=null;draw();changed()};
document.getElementById("rsn").onchange=function(){SNAP=+this.value;draw()};
document.getElementById("rv").onclick=function(e){var b=e.target.closest("button");if(!b)return;RV=b.dataset.v;ZX=1;ZY=1;SEL=null;rollSync()};
document.getElementById("rzx").onclick=function(e){var d=e.target.dataset.d;if(!d)return;ZX=clamp(ZX*(d==="+"?1.25:.8),.4,3);draw()};
document.getElementById("rzy").onclick=function(e){var d=e.target.dataset.d;if(!d)return;ZY=clamp(ZY*(d==="+"?1.25:.8),.5,2.5);draw()};
document.getElementById("rfit").onclick=function(){ZX=1;ZY=1;rollSync()};
document.getElementById("rb").onclick=function(){rpOpen=!rpOpen;rp.classList.toggle("open",rpOpen);document.getElementById("rb").classList.toggle("on",rpOpen);if(rpOpen){tp.classList.remove("open");if(ti<0)ti=0;rollSync();collect(function(){if(rpOpen)rollSync()})}};
addEventListener("resize",function(){if(rpOpen)draw()});
addEventListener("keydown",function(e){if(!rpOpen||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
 if((e.key==="Delete"||e.key==="Backspace")&&SEL&&SEL.n){e.preventDefault();delNote(SEL.n)}
 else if((e.ctrlKey||e.metaKey)&&e.key==="z"){e.preventDefault();undo()}
 else if(e.key==="ArrowRight"){e.preventDefault();tour(ti+1,isP)}else if(e.key==="ArrowLeft"){e.preventDefault();tour(ti-1,isP)}
 else if(e.key===" "){e.preventDefault();if(isP)stopAll();else tour(ti<0?0:ti,true)}});
