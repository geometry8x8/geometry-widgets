(function effects(w,d){
 w.DCEEffects=function(canvas,scene,cfg){
  var sky=canvas.getContext("2d"),seed=19,pts=[],i,prev=-100;if(!sky)return;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  for(i=0;i<cfg.particles;i++)pts.push({x:rand()*448,y:rand()*1152,r:.6+rand()*2.2,v:.5+rand()*1.35,p:rand()*6.29});
  var raf=w.requestAnimationFrame||function(fn){return w.setTimeout(function(){fn(Date.now());},1000/cfg.fps);};
  function frame(ms){raf(frame);if(d.hidden||ms-prev<1000/cfg.fps)return;prev=ms;var state=scene(),t=ms/1000,night=state.light==="night",snow=state.weather==="snow"||state.weather==="sleet",rain=state.weather==="rain"||state.weather==="thunder",p,x,y,a,j;
   sky.clearRect(0,0,448,1152);
   if(night&&state.weather==="clear")for(j=0;j<39;j++){p=pts[j];a=.46*(.42+.58*(1+Math.sin(t*.65+p.p))/2);sky.fillStyle="rgba(215,236,255,"+a+")";sky.beginPath();sky.arc(p.x,p.y*.54,p.r*.55,0,6.29);sky.fill();}
   if(snow||rain)for(j=0;j<Math.min(pts.length,rain?cfg.rainCount:cfg.snowCount);j++){p=pts[j];y=(p.y+t*p.v*(rain?207:30))%1152;x=(448+p.x+(rain?-y*.20:Math.sin(t*.63+p.p)*18))%448;
    if(snow){sky.fillStyle="rgba(225,242,255,"+(.20+p.r*.13)+")";sky.beginPath();sky.arc(x,y,p.r,0,6.29);sky.fill();}
    else{sky.strokeStyle="rgba(191,224,252,"+(.11+p.r*.085)+")";sky.lineWidth=.65+p.r*.27;sky.beginPath();sky.moveTo(x,y);sky.lineTo(x-2.5*p.r,y+9*p.r);sky.stroke();}
   }
  }raf(frame);
 };
})(window,document);
