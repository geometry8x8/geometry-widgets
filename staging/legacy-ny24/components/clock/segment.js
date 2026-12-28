(function clockRenderer(w){
 "use strict";
 var scaleX=.88,scaleY=.95,gap=18,dotRadius=5.3,cacheShapes=null,cacheLit=null,cacheBounds=null;
 function bounds(shapes,lit){
  if(cacheShapes===shapes&&cacheLit===lit)return cacheBounds;
  cacheShapes=shapes;cacheLit=lit;cacheBounds=lit.map(function(active){
   var min=Infinity,max=-Infinity;
   active.split("").forEach(function(j){shapes[+j].split(/\s+/).forEach(function(pt){var x=Number(pt.split(",")[0])*scaleX;min=Math.min(min,x);max=Math.max(max,x);});});
   return {min:min,max:max,width:max-min};
  });return cacheBounds;
 }
 function layout(value,shapes,lit){
  var table=bounds(shapes,lit),chars=value.split(""),width=gap*(chars.length-1),cursor;
  chars.forEach(function(n){width+=n===":"?2*dotRadius:table[+n].width;});
  cursor=(400-width)/2;
  return chars.map(function(n){var left=cursor,span=n===":"?2*dotRadius:table[+n].width,x=n===":"?left+dotRadius:left-table[+n].min;cursor+=span+gap;return {char:n,x:x,left:left,right:left+span};});
 }
 w.DCESegmentLayout=layout;
 w.DCEClock=function(el,value,style,shapes,lit){
  if(el.getAttribute("data-clock-value")===value&&el.getAttribute("data-clock-style")===style)return;
  el.setAttribute("data-clock-value",value);el.setAttribute("data-clock-style",style);
  if(style!=="segment"||!/^\d\d:\d\d$/.test(value)){el.textContent=value;return;}
  var s='<svg viewBox="0 0 400 127" xmlns="http://www.w3.org/2000/svg" aria-label="'+value+'"><defs><linearGradient id="seg" x1="0%" x2="0%" y1="0%" y2="100%"><stop stop-color="#fff"/><stop offset="1" stop-color="#d5e9ff"/></linearGradient></defs>';
  layout(value,shapes,lit).forEach(function(p){
   var x=p.x.toFixed(4);
   if(p.char===":"){s+='<circle cx="'+x+'" cy="48" r="5.3" fill="#e9f6ff"/><circle cx="'+x+'" cy="85" r="5.3" fill="#e9f6ff"/>';return;}
   s+='<g transform="translate('+x+' 3) scale(.88 .95)">';
   lit[+p.char].split("").forEach(function(j){s+='<polygon points="'+shapes[+j]+'" fill="url(#seg)"/>';});s+='</g>';
  });
  el.innerHTML=s+'</svg>';
 };
})(window);
window.DCESegmentShapes=["11,3 57,3 66,11 57,19 11,19 2,11","61,22 69,14 77,22 77,52 69,60 61,52","61,75 69,67 77,75 77,105 69,113 61,105","11,108 57,108 66,116 57,124 11,124 2,116","-9,75 -1,67 7,75 7,105 -1,113 -9,105","-9,22 -1,14 7,22 7,52 -1,60 -9,52","11,56 57,56 66,64 57,72 11,72 2,64"];
window.DCESegmentLit=["012345","12","01346","01236","1256","02356","023456","012","0123456","012356"];
