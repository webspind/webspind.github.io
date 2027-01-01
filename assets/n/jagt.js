(function(){
"use strict";
var D=JSON.parse(document.getElementById("d").textContent),$=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var card=$(".card"),inner=$(".inner"),fin=$(".end-of"),bar=$(".bar i"),key=Object.keys(D.q)[0],n=0,ok=0,miss=[];
var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>',X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function el(t,c,h){var x=document.createElement(t);if(c)x.className=c;if(h!=null)x.textContent=h;return x}
function mood(m){$$(".bj img").forEach(function(i){i.classList.toggle("on",i.dataset.m===m)})}
// Two soft notes up for right, one low for wrong: made here, no sound files.
var ac;function ding(good){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();(good?[[659,0],[988,.09]]:[[196,0]]).forEach(function(f){var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+f[1];o.type="triangle";o.frequency.value=f[0];g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.36);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)})}catch(e){}}
function show(focus){
  var q=D.q[key][n];inner.textContent="";bar.style.width=(n*10+4)+"%";mood("klar");card.classList.remove("done");
  if(q.i){var p=el("div","pic"),im=el("img");im.src="/assets/jp/a/"+q.i+".webp";im.alt="";im.style.objectPosition="50% "+q.y+"%";p.appendChild(im);
    var s=el("small"),a=el("a",0,D.photo+": "+q.cr.a+", "+q.cr.l);a.href=q.cr.p;s.appendChild(a);p.appendChild(s);inner.appendChild(p)}
  var h=el("p","q"+(q.i?"":" long"),q.q);h.tabIndex=-1;h.style.outline="0";inner.appendChild(h);
  var o=el("div","opts");q.o.forEach(function(t,i){var b=el("button");b.type="button";b.appendChild(el("span",0,t));b.onclick=function(){pick(i,o,q)};o.appendChild(b)});inner.appendChild(o);
  if(focus)h.focus({preventScroll:true});
  var nx=D.q[key][n+1];if(nx&&nx.i)new Image().src="/assets/jp/a/"+nx.i+".webp";
}
function pick(i,o,q){
  var good=i===q.c;if(good)ok++;else miss.push(q.i?q.o[q.c]:q.q);
  $$("button",o).forEach(function(b,j){b.disabled=true;if(j===q.c){b.classList.add("ok");b.insertAdjacentHTML("beforeend",TICK)}else if(j===i){b.classList.add("no");b.insertAdjacentHTML("beforeend",X)}});
  card.classList.add("done");ding(good);mood(good?"jubel":"peger");bar.style.width=(n*10+10)+"%";
  var a=el("div","ans"+(good?"":" bad"));a.appendChild(el("h3",0,good?D.right:D.wrong));
  var p=el("p");p.innerHTML=q.x;if(!good&&q.i){p.insertBefore(document.createTextNode(D.itis.replace("{a}",q.o[q.c])+" "),p.firstChild)}a.appendChild(p);
  var b=el("button",0,n===9?D.res:D.next);b.type="button";b.onclick=function(){n++;n<10?show(true):end();up()};a.appendChild(b);inner.appendChild(a);
  b.focus({preventScroll:true});
  setTimeout(function(){var r=b.getBoundingClientRect();if(r.bottom>innerHeight-12)scrollBy({top:r.bottom-innerHeight+20,behavior:"smooth"})},430);
}
function up(){var r=card.getBoundingClientRect();if(r.top<0)scrollBy({top:r.top-12,behavior:"smooth"})}
function end(){
  inner.hidden=true;fin.hidden=false;$(".bar").hidden=true;$(".bar").style.display="none";mood(ok>=8?"kort":ok>=5?"jubel":"klar");
  $(".score b").textContent=ok;$("h2",fin).textContent=ok>=8?D.t3:ok>=5?D.t2:D.t1;$(".fact").textContent=D.fact[key]||D.f;
  var m=$(".miss");m.textContent="";if(miss.length){m.appendChild(el("b",0,D.missed));m.appendChild(document.createTextNode(miss.filter(function(x){return x.length<40}).concat(miss.filter(function(x){return x.length>=40}).slice(0,2)).join(document.documentElement.lang==="ja"?"、":", ")))}
  var v=$(".dial .v");v.style.strokeDasharray="0 100";v.style.opacity=ok?1:0;requestAnimationFrame(function(){requestAnimationFrame(function(){v.style.strokeDasharray=ok*10+" 100"})});
  $("h2",fin).focus({preventScroll:true});
}
function reset(f){n=ok=0;miss=[];inner.hidden=false;fin.hidden=true;$(".bar").hidden=false;$(".bar").style.display="";show(f)}
$(".lite",fin).onclick=function(){reset(true);up()};
$$(".land button").forEach(function(b){b.onclick=function(){key=b.dataset.k;$$(".land button").forEach(function(x){x.setAttribute("aria-pressed",x===b)});reset()}});
show();
})();
