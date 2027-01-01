// The language menu closes by itself, and the language you choose is remembered.
(function(){
  var lp=document.querySelector(".lp");
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("[data-lang]");
    if(a)try{localStorage.setItem("webspindLang",a.getAttribute("data-lang"))}catch(x){}
    if(lp&&lp.open&&!lp.contains(e.target))lp.open=false;
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&lp&&lp.open){lp.open=false;lp.querySelector("summary").focus()}});
})();
