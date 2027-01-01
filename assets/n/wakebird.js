(function(){
"use strict";
var D=JSON.parse(document.getElementById("d").textContent),$=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var root=$(".alarm"),h1=$("h1"),sub=$(".sub"),big=$("button.big"),slots=$$(".slot"),calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
var H=6,M=45,LEAD=1.6,ENTRY=[0,3,6,8.5,11],END=16.4,state="set",raf=0,cur=-1,heard=0,solo=new Audio(),lastSolo=null;
var snd=new Audio();snd.preload="none";
function two(n){return(n<10?"0":"")+n}
function face(mins){
  mins=((Math.round(mins)%1440)+1440)%1440;var h=Math.floor(mins/60),m=mins%60,ap=$(".ap");
  if(D.ampm){ap.hidden=false;ap.textContent=h<12?"AM":"PM";h=h%12||12}
  $('[data-k=h] output').textContent=D.ampm?h:two(h);$('[data-k=m] output').textContent=two(m);
}
function strip(){$$("[data-plus]").forEach(function(t){var x=(H*60+M+ +t.dataset.plus)%1440,h=Math.floor(x/60);t.textContent=(D.ampm?(h%12||12):two(h))+":"+two(x%60)})}
function show(){face(H*60+M);strip()}
function P(v){document.documentElement.style.setProperty("--p",v.toFixed(4))}
function kor(){return $("input[name=kor]:checked").value}
// Each bird looks in towards the middle of the branch.
function seat(){
  D.ch[kor()].forEach(function(b,i){
    var s=slots[i],d=D.b[b],f=d.f,right=i<2||(i===2),flip=!!f[3]!==right,fx=flip?1-f[0]:f[0];
    s.classList.remove("on","sing");s.disabled=true;
    $(".bw",s).innerHTML='<img alt="" src="/assets/wb/b/'+b+'.webp" width="'+d.w+'" height="'+d.h+'" style="--fx:'+fx+";--fy:"+f[1]+";--s:"+f[2]+";--m:"+(flip?-1:1)+'">';
    $("b",s).textContent=D.n[b];s.dataset.bird=b;
    var a=$(".arcs",s),asp=d.w/d.h;
    a.style.transform="translate(calc(var(--h)*"+(f[2]*asp*(right?1-fx:-fx)+(right?.02:-.26)).toFixed(3)+"),calc(var(--h)*"+(-f[2]*f[1]-.02).toFixed(3)+"))"+(right?"":" scaleX(-1)");
    a.style.transformOrigin=right?"0 50%":"50% 50%";
  });
  snd.src="/assets/wb/l/"+kor()+".m4a";
}
function set(s){state=s;root.dataset.state=s;big.textContent=s==="ring"?D.stop:D.start}
function start(){
  stopSolo();heard=0;cur=-1;set("ring");
  slots.forEach(function(s){s.classList.remove("on","sing");s.disabled=true});
  try{snd.currentTime=0}catch(x){}
  var t0=performance.now(),play=snd.play(),silent=false;
  if(play&&play.catch)play.catch(function(){silent=true;t0=performance.now()});
  var n=new Date(),from=n.getHours()*60+n.getMinutes(),to=H*60+M;if(to<=from)to+=1440;
  sub.textContent="\u00a0";
  cancelAnimationFrame(raf);
  (function tick(){
    if(state!=="ring")return;
    var t=silent?(performance.now()-t0)/1000:snd.currentTime;
    var r=Math.min(1,t/LEAD),ez=1-Math.pow(1-r,3);
    face(calm?to:from+(to-from)*ez);
    P(Math.max(0,Math.min(1,(t-LEAD*.4)/11)));
    for(var i=cur+1;i<5;i++)if(t>=LEAD+ENTRY[i]){cur=i;heard=i+1;
      slots.forEach(function(s,j){s.classList.toggle("sing",j===i)});slots[i].classList.add("on");
      h1.textContent=D.n[slots[i].dataset.bird];}
    if(t>=END||snd.ended){finish();return}
    raf=requestAnimationFrame(tick);
  })();
}
function finish(){
  snd.pause();set("done");cancelAnimationFrame(raf);
  if(!heard){heard=1;slots[0].classList.add("on")}
  slots.forEach(function(s,i){s.classList.remove("sing");s.disabled=i>=heard});
  show();h1.textContent=D.woke[slots[0].dataset.bird.replace("-","_")];sub.textContent=D.tap;
  var p=+getComputedStyle(document.documentElement).getPropertyValue("--p"),t0=performance.now();
  (function up(){var k=calm?1:Math.min(1,(performance.now()-t0)/1400);P(p+(1-p)*k);if(k<1&&state==="done")requestAnimationFrame(up)})();
  $("a.big",root).focus({preventScroll:true});
}
function reset(){
  stopSolo();set("set");h1.textContent=D.h;sub.textContent=D.sub;seat();show();
  var t0=performance.now();(function dn(){var k=calm?1:Math.min(1,(performance.now()-t0)/900);P(1-k);if(k<1&&state==="set")requestAnimationFrame(dn)})();
  big.focus({preventScroll:true});
}
function stopSolo(){solo.pause();if(lastSolo)lastSolo.classList.remove("sing");lastSolo=null}
function playSolo(el,file){
  var same=lastSolo===el;stopSolo();if(same)return;
  if(state==="ring")finish();
  solo.src="/assets/wb/l/"+file+".m4a";lastSolo=el;el.classList.add("sing");
  var p=solo.play();if(p&&p.catch)p.catch(function(){if(lastSolo===el)stopSolo()});
}
solo.addEventListener("ended",stopSolo);
big.addEventListener("click",function(){state==="ring"?finish():start()});
$("button.lite").addEventListener("click",reset);
slots.forEach(function(s,i){s.addEventListener("click",function(){playSolo(s,kor()+"-solo-"+i)})});
$$("[data-solo]").forEach(function(b){b.addEventListener("click",function(){playSolo(b,b.dataset.solo)})});
$$("input[name=kor]").forEach(function(i){i.addEventListener("change",seat)});
$$(".dial").forEach(function(d){
  function mv(n){if(d.dataset.k==="h")H=(H+n+24)%24;else M=(M+n*5+60)%60;show()}
  $$("button",d).forEach(function(b){var iv,go=function(){mv(+b.dataset.d)};b.addEventListener("click",go);
    b.addEventListener("pointerdown",function(){clearTimeout(iv);iv=setTimeout(function rep(){go();iv=setTimeout(rep,110)},450)});
    ["pointerup","pointerleave","pointercancel"].forEach(function(n){b.addEventListener(n,function(){clearTimeout(iv)})})});
});
document.addEventListener("visibilitychange",function(){if(document.hidden){if(state==="ring")finish();stopSolo()}});
seat();show();
window.__wb={p:P,finish:finish};
})();
