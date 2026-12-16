(function clockRenderer(w){
 w.DCEClock=function(el,value,style,shapes,lit){
  if(el.getAttribute("data-clock-value")===value&&el.getAttribute("data-clock-style")===style)return;
  el.setAttribute("data-clock-value",value);el.setAttribute("data-clock-style",style);
  if(style!=="segment"||!/^\d\d:\d\d$/.test(value)){el.textContent=value;return;}
  var s='<svg viewBox="0 0 400 127" xmlns="http://www.w3.org/2000/svg" aria-label="'+value+'"><defs><linearGradient id="seg" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="#fff"/><stop offset="1" stop-color="#d5e9ff"/></linearGradient></defs>';
  var digits=value.replace(":","").split(""),positions=[19,112,242,335],min=194.7,max=205.3;
  digits.forEach(function(n,i){lit[+n].split("").forEach(function(j){shapes[+j].split(/\s+/).forEach(function(pt){var x=positions[i]+.88*Number(pt.split(",")[0]);min=Math.min(min,x);max=Math.max(max,x);});});});
  var shift=200-(min+max)/2;s+='<g transform="translate('+shift.toFixed(4)+' 0)">';
  digits.forEach(function(n,i){s+='<g transform="translate('+[19,112,242,335][i]+' 3) scale(.88 .95)">';lit[+n].split("").forEach(function(j){s+='<polygon points="'+shapes[+j]+'" fill="url(#seg)"/>';});s+='</g>';});
  el.innerHTML=s+'<circle cx="200" cy="48" r="5.3" fill="#e9f6ff"/><circle cx="200" cy="85" r="5.3" fill="#e9f6ff"/></g></svg>';
 };
})(window);
window.DCESegmentShapes=["11,3 57,3 66,11 57,19 11,19 2,11","61,22 69,14 77,22 77,52 69,60 61,52","61,75 69,67 77,75 77,105 69,113 61,105","11,108 57,108 66,116 57,124 11,124 2,116","-9,75 -1,67 7,75 7,105 -1,113 -9,105","-9,22 -1,14 7,22 7,52 -1,60 -9,52","11,56 57,56 66,64 57,72 11,72 2,64"];
window.DCESegmentLit=["012345","12","01346","01236","1256","02356","023456","012","0123456","012356"];
