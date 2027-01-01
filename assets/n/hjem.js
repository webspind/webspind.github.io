(function(){
"use strict";
var b=document.querySelector(".bird"),a=null;
b.addEventListener("click",function(){
  if(!a){a=new Audio("/assets/wb/l/english-garden-solo-0.m4a");["pause","ended"].forEach(function(n){a.addEventListener(n,function(){b.classList.remove("sing")})});a.addEventListener("playing",function(){b.classList.add("sing")})}
  if(a.paused){a.currentTime=0;a.play().catch(function(){})}else a.pause();
});
var c=document.querySelector(".card");if(!c)return;
var o=[].slice.call(c.querySelectorAll(".opts button"));
o.forEach(function(x){x.addEventListener("click",function(){
  var good=x.dataset.ok==="1",r=c.querySelector(".ans");
  o.forEach(function(y){y.disabled=true;if(y.dataset.ok==="1")y.classList.add("ok")});if(!good)x.classList.add("no");
  r.querySelector("b").textContent=good?c.dataset.r:c.dataset.w;r.classList.toggle("bad",!good);r.hidden=false;
  [].forEach.call(document.querySelectorAll(".bj img"),function(i){i.classList.toggle("on",i.dataset.m===(good?"jubel":"peger"))});
  r.querySelector("a").focus({preventScroll:true});
})});
})();
