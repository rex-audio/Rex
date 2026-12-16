var COL={"chordseq.html":"#5aa9ff","harmonic-grid.html":"#4ad07a","harmonic-tuner-pads.html":"#f0a050","harmonic-circle.html":"#38d6d0","harmonic-tuner-wood.html":"#e8d04a","rex-keys-progression.html":"#c58cff"},NOTES={},NAME={"chordseq.html":"ChordSeq","harmonic-grid.html":"Harmonic Grid","harmonic-tuner-pads.html":"Chord Pads","harmonic-circle.html":"Harmonic Circle","harmonic-tuner-wood.html":"Wood Tuner","rex-keys-progression.html":"Rex Keys"};
TOUR.forEach(function(x,i){x.idx=i;if(x.blocks)NOTES[i]=x.blocks;});
addEventListener("message",function(e){var n=e.data&&e.data.rexNotes;if(n&&n.idx!=null){NOTES[n.idx]=n.bars;if(rpOpen)draw();}});
function collect(done){var pend=TOUR.filter(function(x){return !NOTES[x.idx]});if(!pend.length)return done();
 var pages=[];pend.forEach(function(x){if(pages.indexOf(x.page)<0)pages.push(x.page)});
 (function nextPage(){var pg=pages.shift();if(!pg)return done();var hf=document.createElement("iframe");hf.style.display="none";document.body.appendChild(hf);
  hf.onload=function(){var items=pend.filter(function(x){return x.page===pg});(function nx(){var it=items.shift();if(!it){hf.remove();return nextPage();}
   hf.contentWindow.postMessage({rexTour:true,play:false,name:it.name,idx:it.idx},"*");var w=0;(function wait(){if(NOTES[it.idx]||w++>60)return nx();setTimeout(wait,100)})();})();};
  hf.srcdoc=PAGES[pg];})();}

/* ---------- the piano roll ---------- */
var rpOpen=false,rp=document.getElementById("rp"),RV="one",ZX=1,ZY=1,hover=null,flash=null,HIT=[],BARHIT=[],G={};
var PCN=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],BLK=[1,3,6,8,10];
function pcOf(m){return((Math.round(m)%12)+12)%12}
function nn(m){var r=Math.round(m);return PCN[pcOf(r)]+(Math.floor(r/12)-1)}
function cents(m){return Math.round((m-Math.round(m))*100)}
function nlabel(m){var c=cents(m);return nn(m)+(c?(c>0?"+":"")+c+"¢":"")}
/* a chord name worked out from the notes (an estimate, microtones are rounded) */
var CT=[["",[0,4,7]],["m",[0,3,7]],["dim",[0,3,6]],["aug",[0,4,8]],["sus2",[0,2,7]],["sus4",[0,5,7]],["5",[0,7]],["6",[0,4,7,9]],["m6",[0,3,7,9]],["7",[0,4,7,10]],["maj7",[0,4,7,11]],["m7",[0,3,7,10]],["m♭5",[0,3,6,10]],["dim7",[0,3,6,9]],["mMaj7",[0,3,7,11]],["add9",[0,4,7,2]],["madd9",[0,3,7,2]],["6/9",[0,4,7,9,2]],["9",[0,4,7,10,2]],["maj9",[0,4,7,11,2]],["m9",[0,3,7,10,2]],["11",[0,4,7,10,2,5]],["m11",[0,3,7,10,2,5]]];
function chordName(ms){if(!ms||!ms.length)return"";var pcs={},bass=1e9;ms.forEach(function(m){pcs[pcOf(m)]=1;bass=Math.min(bass,Math.round(m))});var keys=Object.keys(pcs).map(Number),bpc=pcOf(bass),best=null,bs=-1e9;
 if(keys.length===1)return PCN[keys[0]];
 keys.forEach(function(r){CT.forEach(function(t){var iv=t[1],miss=0,extra=0;iv.forEach(function(i,k){if(!pcs[(r+i)%12]&&!(i===7&&iv.length>=4))miss++});if(miss)return;keys.forEach(function(p){if(iv.indexOf(((p-r)%12+12)%12)<0)extra++});
  var s=iv.length-2.2*extra+(r===bpc?1.6:0)+(t[0]===""||t[0]==="m"?.3:0);if(s>bs){bs=s;best=[r,t[0]]}})});
 if(!best||bs<=0)return PCN[bpc]+"?";return PCN[best[0]]+best[1]+(best[0]!==bpc?"/"+PCN[bpc]:"");}
/* a small sound for auditioning notes: soft electric-piano-ish tone, played in this page */
var RA=null;function ra(){if(!RA){try{RA=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(RA&&RA.state==="suspended")RA.resume();return RA}
function tone(m,when,dur){var a=ra();if(!a)return;var t=a.currentTime+(when||0)+.005,f=440*Math.pow(2,(m-69)/12),g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+(dur||1.1));g.connect(a.destination);
 [[1,"sine",1],[2,"sine",.28],[4,"triangle",.07]].forEach(function(p){var o=a.createOscillator(),gg=a.createGain();o.type=p[1];o.frequency.value=f*p[0];gg.gain.value=p[2];o.connect(gg);gg.connect(g);o.start(t);o.stop(t+(dur||1.1)+.05)})}
function chordAud(ms){ms.slice().sort(function(a,b){return a-b}).forEach(function(m,i){tone(m,i*.018,1.4)})}

function bounds(items){var lo=127,hi=0;items.forEach(function(x){var nb=NOTES[x.idx];if(!nb)return;nb.forEach(function(b){b.forEach(function(m){lo=Math.min(lo,m);hi=Math.max(hi,m)})})});if(lo>hi){lo=55;hi=79}return[Math.floor(lo),Math.ceil(hi)]}
function draw(){
 var wrap=document.getElementById("rw"),items=RV==="one"?[TOUR[Math.max(ti,0)]]:TOUR.slice(),dpr=RV==="one"?Math.min(window.devicePixelRatio||1,2.5):1;
 var b=bounds(items),lo=b[0]-(RV==="one"?3:2),hi=b[1]+(RV==="one"?3:2);
 if(RV==="one"){while(hi-lo<23){lo--;if(hi-lo<23)hi++}}
 /* start and end on a C-to-B boundary look: pad to whole rows only */
 var rows=hi-lo+1,KW=58,HH=48,availH=Math.max(160,wrap.clientHeight-HH-4),availW=Math.max(260,wrap.clientWidth-KW-2);
 var RH=RV==="one"?Math.max(15,Math.min(30,Math.floor(availH/rows)))*ZY:15*ZY*.85;RH=Math.max(8,Math.round(RH));
 var BW=RV==="one"?Math.max(56,Math.floor(availW/4))*ZX:84*ZX;BW=Math.max(30,Math.round(BW));
 var nbars=items.length*4,GW=nbars*BW,GH=rows*RH;
 G={lo:lo,hi:hi,RH:RH,BW:BW,KW:KW,HH:HH,items:items};
 var cn=document.getElementById("rin");cn.style.setProperty("--kw",KW+"px");cn.style.setProperty("--hh",HH+"px");
 function setup(c,w,h){c.style.width=w+"px";c.style.height=h+"px";c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);var g=c.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);return g}
 var gk=setup(document.getElementById("rk"),KW,GH),gh=setup(document.getElementById("rhd"),GW,HH),gc=setup(document.getElementById("rcorner"),KW,HH),gg=setup(document.getElementById("rc"),GW,GH);
 var curIdx=ti;
 /* rows */
 for(var m=lo;m<=hi;m++){var y=(hi-m)*RH,pc=pcOf(m),bk=BLK.indexOf(pc)>=0;gg.fillStyle=bk?"#0c141b":"#111c26";gg.fillRect(0,y,GW,RH);
  if(pc===0){gg.fillStyle="#2f4254";gg.fillRect(0,y+RH-1,GW,1)}else if(pc===5||pc===11){gg.fillStyle="#1c2b38";gg.fillRect(0,y+RH-1,GW,1)}
  if(hover&&hover.m===m){gg.fillStyle="rgba(255,255,255,.07)";gg.fillRect(0,y,GW,RH)}}
 /* beat grid: 4 beats a bar, stronger bar lines */
 for(var i=0;i<=nbars*4;i++){var x=i*BW/4,bar=i%4===0;gg.fillStyle=bar?(i%16===0?"#4c6378":"#2c3d4d"):"#16222d";gg.fillRect(Math.round(x),0,bar?(i%16===0?2:1):1,GH)}
 /* piano keys */
 gk.fillStyle="#0d141b";gk.fillRect(0,0,KW,GH);
 for(m=lo;m<=hi;m++){y=(hi-m)*RH;pc=pcOf(m);bk=BLK.indexOf(pc)>=0;var hot=(hover&&hover.m===m)||(flash&&flash.k&&Math.round(flash.m)===m);
  if(!bk){gk.fillStyle=hot?"#ffe9a8":"#e9eef2";gk.fillRect(0,y,KW,RH);gk.fillStyle="#9aa8b4";gk.fillRect(0,y+RH-1,KW,1)}
  else{gk.fillStyle="#e9eef2";gk.fillRect(0,y,KW,RH);gk.fillStyle=hot?"#8a6a1a":"#151c23";gk.fillRect(0,y+1,Math.round(KW*.64),RH-2);gk.fillStyle="#9aa8b4";gk.fillRect(0,y+RH-1,KW,1)}
  var showN=(RH>=13)||pc===0||pc===5;if(showN){gk.font=(bk?"600 ":"700 ")+Math.max(8,Math.min(11,RH-3))+"px Arial";gk.textBaseline="middle";gk.fillStyle=bk?"#cfd9e1":(pc===0?"#0b1117":"#4f5f6c");gk.fillText(bk?PCN[pc]:nn(m),bk?4:KW-gk.measureText(nn(m)).width-5,y+RH/2+.5);}}
 gk.fillStyle="#2a3b4a";gk.fillRect(KW-1,0,1,GH);
 /* header: progression band + bar chord names */
 gh.fillStyle="#0d141b";gh.fillRect(0,0,GW,HH);BARHIT=[];
 items.forEach(function(it,k){var x0=k*4*BW,col=COL[it.page]||"#ccc",on=it.idx===curIdx;
  gh.fillStyle=col;gh.globalAlpha=on?1:.55;gh.fillRect(x0,0,4*BW,22);gh.globalAlpha=1;gh.fillStyle="#0b1117";gh.font="700 12px Arial";gh.textBaseline="middle";
  var tt=(it.idx+1)+". "+it.t+"  ·  "+(NAME[it.page]||"");gh.save();gh.beginPath();gh.rect(x0+4,0,4*BW-8,22);gh.clip();gh.fillText("▶ "+tt,x0+7,11.5);gh.restore();
  BARHIT.push({kind:"prog",x0:x0,x1:x0+4*BW,y0:0,y1:22,idx:it.idx});
  var nb=NOTES[it.idx]||[];for(var bi=0;bi<4;bi++){var bx=x0+bi*BW,ch=nb[bi]?chordName(nb[bi]):"";
   gh.fillStyle=on?"#14202b":"#0d141b";gh.fillRect(bx,22,BW,HH-22);gh.fillStyle="#2c3d4d";gh.fillRect(bx,22,1,HH-22);
   gh.fillStyle="#7a90a3";gh.font="600 10px Arial";gh.fillText(String(bi+1),bx+5,35);gh.fillStyle=on?"#ffffff":"#b9c8d4";gh.font="700 "+(BW>=70?14:12)+"px Arial";gh.fillText(nb[bi]?(ch||"–"):(NOTES[it.idx]?"rest":"…"),bx+18,35.5);
   BARHIT.push({kind:"bar",x0:bx,x1:bx+BW,y0:22,y1:HH,idx:it.idx,bar:bi});}
  gh.fillStyle="#4c6378";gh.fillRect(x0,0,2,HH)});
 gh.fillStyle="#2a3b4a";gh.fillRect(0,HH-1,GW,1);
 gc.fillStyle="#0d141b";gc.fillRect(0,0,KW,HH);gc.fillStyle="#7a90a3";gc.font="600 10px Arial";gc.textBaseline="middle";gc.fillText("bar · chord",5,35);gc.fillStyle="#2a3b4a";gc.fillRect(KW-1,0,1,HH);gc.fillRect(0,HH-1,KW,1);
 /* notes */
 HIT=[];
 items.forEach(function(it,k){var nb=NOTES[it.idx],x0=k*4*BW,col=COL[it.page]||"#ccc",on=it.idx===curIdx;
  if(!nb){gg.fillStyle="#7a90a3";gg.font="13px Arial";gg.textBaseline="middle";gg.fillText("reading the notes…",x0+12,GH/2);return}
  if(on&&RV==="all"){gg.fillStyle="rgba(224,184,74,.08)";gg.fillRect(x0,0,4*BW,GH)}
  nb.forEach(function(ms,bi){var sorted=ms.slice().sort(function(a,b){return a-b});sorted.forEach(function(mm,ni){var m0=Math.round(mm);if(m0<lo||m0>hi)return;var x=x0+bi*BW+2,w=BW-4,y=(hi-m0)*RH+1,h=RH-2,c=cents(mm);
   var isF=flash&&flash.idx===it.idx&&flash.bar===bi&&Math.abs(flash.m-mm)<.001,isH=hover&&hover.note&&hover.note.idx===it.idx&&hover.note.bar===bi&&hover.note.m===mm;
   gg.globalAlpha=on||RV==="one"?1:.62;
   var gr=gg.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,col);gr.addColorStop(1,shade(col,-.28));gg.fillStyle=gr;rr(gg,x,y,w,h,Math.min(4,h/2.5));gg.fill();
   gg.strokeStyle=isF||isH?"#ffffff":"rgba(0,0,0,.5)";gg.lineWidth=isF||isH?2:1;rr(gg,x+.5,y+.5,w-1,h-1,Math.min(4,h/2.5));gg.stroke();
   gg.fillStyle="rgba(255,255,255,.28)";gg.fillRect(x+2,y+1,w-4,1);
   gg.globalAlpha=1;
   if(h>=10&&w>=26){gg.font="700 "+Math.max(8,Math.min(13,h-3))+"px Arial";gg.textBaseline="middle";gg.fillStyle="#0b1117";var lab=nlabel(mm);if(gg.measureText(lab).width>w-6)lab=nn(mm);gg.fillText(lab,x+5,y+h/2+.5)}
   HIT.push({x:x,y:y,w:w,h:h,m:mm,idx:it.idx,bar:bi,k:k})})})});
 /* the current progression outline in the all view */
 if(RV==="all"){var ci=items.findIndex(function(x){return x.idx===curIdx});if(ci>=0){gg.strokeStyle="#e0b84a";gg.lineWidth=2;gg.strokeRect(ci*4*BW+1,1,4*BW-2,GH-2)}}
 var h=document.getElementById("rl");h.innerHTML=Object.keys(COL).map(function(k){return "<span><i style=\"background:"+COL[k]+"\"></i>"+NAME[k]+"</span>"}).join("")+"<span style=\"margin-left:auto\">chord names are estimated from the notes</span>";
 var seg=document.getElementById("rv");seg.children[0].className=RV==="one"?"on":"";seg.children[1].className=RV==="all"?"on":"";}
function shade(hex,p){var n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;function f(v){return Math.max(0,Math.min(255,Math.round(v*(1+p))))}return"rgb("+f(r)+","+f(g)+","+f(b)+")"}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function rollSync(){if(!rpOpen)return;draw();var w=document.getElementById("rw"),it=TOUR[ti];if(RV==="all"){var k=ti;w.scrollLeft=Math.max(0,k*4*G.BW-40)}else{w.scrollLeft=0;var nb=NOTES[ti];if(nb){var b=bounds([it]);w.scrollTop=Math.max(0,(G.hi-b[1])*G.RH-20)}}}
function pt(e,c){var r=c.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function hitAt(p){for(var i=HIT.length-1;i>=0;i--){var h=HIT[i];if(p.x>=h.x&&p.x<=h.x+h.w&&p.y>=h.y&&p.y<=h.y+h.h)return h}return null}
function setReadout(t){document.getElementById("rr").textContent=t||""}
function noteInfo(m){var f=440*Math.pow(2,(m-69)/12);return nlabel(m)+" · "+f.toFixed(1)+" Hz"}
function flashNote(o){flash=o;draw();clearTimeout(flashNote.t);flashNote.t=setTimeout(function(){flash=null;if(rpOpen)draw()},380)}
var gridC=document.getElementById("rc");
gridC.addEventListener("pointermove",function(e){var p=pt(e,gridC),h=hitAt(p),m=G.hi-Math.floor(p.y/G.RH),nh=h?{m:m,note:{idx:h.idx,bar:h.bar,m:h.m}}:{m:m};
 var same=hover&&hover.m===nh.m&&((hover.note&&nh.note&&hover.note.idx===nh.note.idx&&hover.note.bar===nh.note.bar&&hover.note.m===nh.note.m)||(!hover.note&&!nh.note));if(same)return;hover=nh;setReadout(h?noteInfo(h.m)+" · bar "+(h.bar+1):nn(m));draw();});
gridC.addEventListener("pointerleave",function(){hover=null;setReadout("");draw()});
gridC.addEventListener("click",function(e){var p=pt(e,gridC),h=hitAt(p),k=Math.floor(p.x/(4*G.BW)),it=G.items[Math.min(k,G.items.length-1)],bar=Math.max(0,Math.min(3,Math.floor((p.x-k*4*G.BW)/G.BW)));
 if(h){tone(h.m,0,1.2);flashNote({idx:h.idx,bar:h.bar,m:h.m});setReadout(noteInfo(h.m));if(it&&it.idx!==ti)selectOnly(it.idx);return}
 var nb=it&&NOTES[it.idx];if(nb&&nb[bar]&&nb[bar].length){chordAud(nb[bar]);setReadout(chordName(nb[bar])+" · bar "+(bar+1))}
 if(it&&it.idx!==ti)selectOnly(it.idx);});
function selectOnly(i){var was=isP;if(was)stopAll();ti=(i+TOUR.length)%TOUR.length;tour(ti,false);}
document.getElementById("rhd").addEventListener("click",function(e){var p=pt(e,this);for(var i=0;i<BARHIT.length;i++){var b=BARHIT[i];if(p.x>=b.x0&&p.x<b.x1&&p.y>=b.y0&&p.y<b.y1){
 if(b.kind==="prog"){tour(b.idx,true)}else{var nb=NOTES[b.idx];if(nb&&nb[b.bar]){chordAud(nb[b.bar]);setReadout(chordName(nb[b.bar])+" · bar "+(b.bar+1))}if(b.idx!==ti)selectOnly(b.idx)}return}}});
var keysC=document.getElementById("rk");
keysC.addEventListener("click",function(e){var p=pt(e,keysC),m=G.hi-Math.floor(p.y/G.RH);tone(m,0,1.3);flashNote({m:m,k:1,idx:-1,bar:-1});setReadout(nn(m)+" · "+(440*Math.pow(2,(m-69)/12)).toFixed(1)+" Hz")});
document.getElementById("rv").onclick=function(e){var b=e.target.closest("button");if(!b)return;RV=b.dataset.v;ZX=1;ZY=1;rollSync()};
document.getElementById("rzx").onclick=function(e){var d=e.target.dataset.d;if(!d)return;ZX=Math.max(.4,Math.min(3,ZX*(d==="+"?1.25:.8)));draw()};
document.getElementById("rzy").onclick=function(e){var d=e.target.dataset.d;if(!d)return;ZY=Math.max(.5,Math.min(2.5,ZY*(d==="+"?1.25:.8)));draw()};
document.getElementById("rfit").onclick=function(){ZX=1;ZY=1;rollSync()};
document.getElementById("rb").onclick=function(){rpOpen=!rpOpen;rp.classList.toggle("open",rpOpen);document.getElementById("rb").classList.toggle("on",rpOpen);if(rpOpen){tp.classList.remove("open");if(ti<0)ti=0;rollSync();collect(function(){if(rpOpen)rollSync()})}};
addEventListener("resize",function(){if(rpOpen)draw()});
addEventListener("keydown",function(e){if(!rpOpen||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;if(e.key==="ArrowRight"){e.preventDefault();tour(ti+1,isP)}else if(e.key==="ArrowLeft"){e.preventDefault();tour(ti-1,isP)}else if(e.key===" "){e.preventDefault();if(isP)stopAll();else tour(ti<0?0:ti,true)}});
