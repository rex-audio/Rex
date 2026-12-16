
var COL={"chordseq.html":"#5aa9ff","harmonic-grid.html":"#4ad07a","harmonic-tuner-pads.html":"#f0a050","harmonic-circle.html":"#38d6d0","harmonic-tuner-wood.html":"#e8d04a","rex-keys-progression.html":"#c58cff"},NOTES={},NAME={"chordseq.html":"ChordSeq","harmonic-grid.html":"Harmonic Grid","harmonic-tuner-pads.html":"Chord Pads","harmonic-circle.html":"Harmonic Circle","harmonic-tuner-wood.html":"Wood Tuner","rex-keys-progression.html":"Rex Keys"};
TOUR.forEach(function(x,i){x.idx=i;if(x.blocks)NOTES[i]=x.blocks;});
addEventListener("message",function(e){var n=e.data&&e.data.rexNotes;if(n&&n.idx!=null){NOTES[n.idx]=n.bars;if(rpOpen)draw();}});
function collect(done){var pend=TOUR.filter(function(x){return !NOTES[x.idx]});if(!pend.length)return done();
 var pages=[];pend.forEach(function(x){if(pages.indexOf(x.page)<0)pages.push(x.page)});
 (function nextPage(){var pg=pages.shift();if(!pg)return done();var hf=document.createElement("iframe");hf.style.display="none";document.body.appendChild(hf);
  hf.onload=function(){var items=pend.filter(function(x){return x.page===pg});(function nx(){var it=items.shift();if(!it){hf.remove();return nextPage();}
   hf.contentWindow.postMessage({rexTour:true,play:false,name:it.name,idx:it.idx},"*");var w=0;(function wait(){if(NOTES[it.idx]||w++>60)return nx();setTimeout(wait,100)})();})();};
  hf.srcdoc=PAGES[pg];})();}
var rpOpen=false,rp=document.getElementById("rp");
function nn(m){var r=Math.round(m);return ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"][((r%12)+12)%12]+(Math.floor(r/12)-1)}
function draw(){var items=TOUR.slice(),BW=64,LW=40,HH=34,RH=6;
 var lo=127,hi=0;items.forEach(function(x){if(!NOTES[x.idx])return;NOTES[x.idx].forEach(function(b){b.forEach(function(m){lo=Math.min(lo,m);hi=Math.max(hi,m)})})});
 if(lo>hi){lo=48;hi=72}lo=Math.floor(lo)-1;hi=Math.ceil(hi)+1;var bars=0;items.forEach(function(x){bars+=4});
 var c=document.getElementById("rc"),W=LW+bars*BW,H=HH+(hi-lo+1)*RH;c.width=W;c.height=H;var g=c.getContext("2d");g.fillStyle="#0b1117";g.fillRect(0,0,W,H);
 for(var m=lo;m<=hi;m++){var y=HH+(hi-m)*RH,blk=[1,3,6,8,10].indexOf(((m%12)+12)%12)>=0;g.fillStyle=blk?"#0d151c":"#101a22";g.fillRect(LW,y,W-LW,RH);if(m%12===0){g.fillStyle="#2a3b4a";g.fillRect(LW,y+RH-1,W-LW,1);}}
 var x0=LW;items.forEach(function(it,k){var col=COL[it.page]||"#ccc";g.fillStyle=col;g.fillRect(x0,0,3,H);g.font="11px Arial";g.fillText((it.idx+1)+". "+it.t,x0+6,13);g.fillStyle="#7a90a3";g.fillText(NAME[it.page]+(it.st.indexOf("stand-in")===0?" (stand-in)":""),x0+6,27);
  var nb=NOTES[it.idx]||[];if(it.idx===ti){g.fillStyle="rgba(224,184,74,.12)";g.fillRect(x0,HH,4*BW,H-HH);g.strokeStyle="#e0b84a";g.lineWidth=2;g.strokeRect(x0+1,1,4*BW-2,H-2);}if(!NOTES[it.idx]){g.fillStyle="#7a90a3";g.fillText("loading notes...",x0+8,HH+20);}for(var b=0;b<4;b++){var bx=x0+b*BW;g.fillStyle="#1f2e3b";g.fillRect(bx+BW-1,HH,1,H-HH);(nb[b]||[]).forEach(function(m){var y=HH+(hi-m)*RH-RH/2+RH/2;g.fillStyle=col;g.globalAlpha=it.st.indexOf("stand-in")===0?.55:.95;g.fillRect(bx+2,y-RH/2+1,BW-4,RH-2);g.globalAlpha=1;});}
  it._x=x0;x0+=4*BW;});
 g.fillStyle="#0d141b";g.fillRect(0,0,LW,H);g.fillStyle="#7a90a3";g.font="10px Arial";for(m=lo;m<=hi;m++){if(((m%12)+12)%12===0||((m%12)+12)%12===7)g.fillText(nn(m),3,HH+(hi-m)*RH+RH);}
 var h=document.getElementById("rh");h.innerHTML="<b style=\"color:#dbe6ee\">All progressions side by side, 4 bars each. Click a block to play it.</b>"+Object.keys(COL).map(function(k){return "<span><i style=\"background:"+COL[k]+"\"></i>"+NAME[k]+"</span>"}).join("");
 c._items=items;c._BW=BW;c._LW=LW;}
document.getElementById("rc").onclick=function(e){var c=this,r=c.getBoundingClientRect(),x=(e.clientX-r.left)*(c.width/r.width);var it=null;(c._items||[]).forEach(function(i){if(x>=i._x&&x<i._x+4*c._BW)it=i});if(it){tour(it.idx,true);}};
document.getElementById("rb").onclick=function(){rpOpen=!rpOpen;rp.classList.toggle("open",rpOpen);if(rpOpen){tp.classList.remove("open");draw();collect(function(){draw()});var xx=TOUR[ti];if(xx&&xx._x!=null)document.getElementById("rw").scrollLeft=Math.max(0,xx._x-60);}};
