(function effects(w,d){
 "use strict";
 w.DCEEffects=function(canvas,scene,cfg,requested){
  var ctx=canvas.getContext("2d");if(!ctx)return;
  var W=canvas.width,H=canvas.height,F=340,seed=19,profiles=cfg.profiles,order=["lite","cinematic","max"],level=Math.max(0,order.indexOf(requested||cfg.defaultProfile)),ceiling=level;
  var profile=profiles[order[level]],pts=[],sprites=[],mist=[],stars=[],bursts=[],last=null,lastDraw=-1,measure=0,frames=0,slow=0,good=0,fireTime=0,previousEvent="",elapsed=0,kindLast="";
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647;}
  function range(a,b){return a+(b-a)*rnd();}
  function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
  function make(wi,he){var c=d.createElement("canvas");c.width=wi;c.height=he;return c;}
  function sprite(kind,variant){
   var c=make(80,80),g=c.getContext("2d"),r=40,i,j,a,x,y;
   g.translate(r,r);
   if(kind==="bokeh"){var q=g.createRadialGradient(0,0,0,0,0,38);q.addColorStop(0,"rgba(244,250,255,.93)");q.addColorStop(.24,"rgba(231,243,255,.68)");q.addColorStop(.66,"rgba(197,221,255,.23)");q.addColorStop(1,"rgba(197,221,255,0)");g.fillStyle=q;g.fillRect(-40,-40,80,80);return c;}
   if(kind==="powder"){for(i=0;i<9;i++){x=range(-20,20);y=range(-20,20);g.fillStyle="rgba(240,248,255,"+range(.25,.7)+")";g.beginPath();g.arc(x,y,range(4,13),0,6.284);g.fill();}return c;}
   g.strokeStyle="#eef8ff";g.lineCap="round";g.lineJoin="round";g.lineWidth=variant===2?3.8:2.8;
   for(i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-33);
    for(j=0;j<(variant===0?2:3);j++){a=13+j*8;g.moveTo(0,-a);g.lineTo(-7-variant*2,-a-6);g.moveTo(0,-a);g.lineTo(7+variant*2,-a-6);}g.stroke();
    if(variant===2){g.beginPath();g.moveTo(0,-22);g.lineTo(-7,-29);g.lineTo(0,-36);g.lineTo(7,-29);g.closePath();g.stroke();}g.restore();}
   if(variant===1){g.beginPath();for(i=0;i<=6;i++){a=i*Math.PI/3;g.lineTo(Math.sin(a)*9,Math.cos(a)*9);}g.stroke();}
   return c;
  }
  for(var i=0;i<3;i++)sprites.push(sprite("crystal",i));
  sprites.push(sprite("powder",0),sprite("bokeh",0));
  // Soft noise sprites, generated once; no per-frame blur or shader required.
  for(i=0;i<4;i++){var c=make(224,96),g=c.getContext("2d");for(var j=0;j<33;j++){var x=range(25,200),y=range(19,77),r=range(16,40),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(201,222,241,.13)");gr.addColorStop(.48,"rgba(201,222,241,.055)");gr.addColorStop(1,"rgba(201,222,241,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}mist.push(c);}
  function project(p){var k=F/(F+p.z);return {x:W/2+p.x*k,y:H/2+p.y*k,k:k};}
  function spawn(p,initial){p.z=range(20,1100);var k=F/(F+p.z);p.x=range(-W*.62/k,W*.62/k);p.y=initial?range(-H*.59/k,H*.59/k):(-H*.60/k);p.v=range(35,100);p.r=range(3,10);p.spin=range(-1.5,1.5);p.angle=range(0,6.28);p.phase=range(0,6.28);p.shape=Math.floor(rnd()*4);p.alpha=range(.32,.9);}
  for(i=0;i<profiles.max.rain;i++){var p={};spawn(p,true);pts.push(p);}
  for(i=0;i<50;i++)stars.push({x:range(10,W-10),y:range(12,H*.44),r:range(.5,1.6),p:range(0,6.28)});
  function quality(delta,t){if(!cfg.adaptive)return;measure+=delta;frames++;if(measure<2)return;var fps=frames/measure;measure=0;frames=0;
   if(fps<profile.fps*.74){slow++;good=0;}else if(fps>profile.fps*.92){good++;slow=0;}else{slow=0;good=0;}
   if(slow>=2&&level>0){level--;slow=0;good=0;}else if(good>=8&&level<ceiling){level++;good=0;slow=0;}profile=profiles[order[level]];canvas.setAttribute("data-quality",order[level]);}
  canvas.setAttribute("data-quality",order[level]);
  function atmospheric(state,t){
   var kind=state.weather,night=state.light==="night",fog=kind==="fog",overcast=/cloud|rain|thunder|sleet|snow/.test(kind),n=profile.layers;
   if(night&&kind==="clear"){for(var j=0;j<stars.length;j++){var s=stars[j];ctx.globalAlpha=.3+.35*(.5+.5*Math.sin(t*.67+s.p));ctx.fillStyle="#e2f0ff";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.28);ctx.fill();}}
   if(fog||overcast){for(j=0;j<n;j++){var near=j/(n-1),width=530+near*300,yy=(fog?H*.43:H*.13)+near*(fog?H*.31:H*.23),xx=(W-width)*.5+Math.sin(t*(.035+near*.03)+j*2.1)*(30+near*50);ctx.globalAlpha=(fog?.25:.09)*(1+near*.45)*(night?.72:1);ctx.drawImage(mist[j%4],xx,yy,width,(fog?190:135)+near*110);}}
   if(!night&&!fog&&!overcast&&state.light!=="day"){
    var sx=state.light==="dawn"?W*.18:W*.82,sy=H*.25,gl=ctx.createRadialGradient(sx,sy,4,sx,sy,W*.85);gl.addColorStop(0,"rgba(255,203,133,.14)");gl.addColorStop(.35,"rgba(255,184,122,.065)");gl.addColorStop(1,"rgba(255,184,122,0)");ctx.globalAlpha=1;ctx.fillStyle=gl;ctx.fillRect(0,0,W,H*.75);
    ctx.globalAlpha=.055;ctx.fillStyle="#ffd6a0";for(j=0;j<Math.min(4,n);j++){ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-110+j*125,H*.77);ctx.lineTo(sx-63+j*125,H*.77);ctx.closePath();ctx.fill();}
   }ctx.globalAlpha=1;
  }
  function precipitation(state,dt,t){var rain=state.weather==="rain"||state.weather==="thunder",snow=state.weather==="snow"||state.weather==="sleet";if(!rain&&!snow)return;var amount=typeof state.precip==="number"?clamp(.7+state.precip*.16,.45,1.25):1,limit=Math.min(pts.length,Math.round((rain?profile.rain:profile.snow)*amount)),wind=typeof state.wind==="number"?clamp(state.wind*4,0,80):14;
   for(var i=0;i<limit;i++){var p=pts[i],mix=state.weather==="sleet"&&i%3===0,isRain=rain||mix,old=project(p);p.y+=dt*(isRain?480+p.v*5:p.v);p.x+=dt*(isRain?-28-wind:wind+Math.sin(t*.9+p.phase)*21);p.z-=dt*(isRain?14:8);p.angle+=dt*p.spin;
    var a=project(p);if(p.z<5||a.y>H+35||a.x< -100||a.x>W+100){spawn(p,false);continue;}
    var size=(p.r+2)*a.k,alpha=p.alpha*(.4+.6*a.k);ctx.globalAlpha=alpha;
    if(isRain){var dx=(-28-wind)*a.k*.04,len=(19+p.v*.42)*a.k;ctx.strokeStyle=state.light==="night"?"#c5d9f5":"#e2efff";ctx.lineWidth=Math.max(.6,1.8*a.k);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(a.x-dx,a.y-len);ctx.lineTo(a.x,a.y);ctx.stroke();}
    else {var tex=p.z<95&&i%3===0?sprites[4]:sprites[p.shape];size*=p.z<95?2.2:1.35;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(p.angle);ctx.scale(.65+.35*Math.abs(Math.sin(t*.7+p.phase)),1);ctx.drawImage(tex,-size,-size,size*2,size*2);ctx.restore();}
   }ctx.globalAlpha=1;
  }
  function newBurst(){var center={x:range(-175,175),y:range(-490,-280),z:range(130,370)},color=["#ffd18d","#f8e6bf","#d4e8ff","#ffb4a6"][Math.floor(rnd()*4)],particles=[],n=profile.sparks;for(var i=0;i<n;i++){var u=range(-1,1),a=range(0,6.28),r=Math.sqrt(1-u*u),v=range(75,165);particles.push({x:center.x,y:center.y,z:center.z,vx:r*Math.cos(a)*v,vy:u*v,vz:r*Math.sin(a)*v,life:range(1.65,3.2),r:range(.8,2.2)});}bursts.push({p:particles,age:0,color:color});}
  function fireworks(dt,t){fireTime+=dt;if(fireTime>3.3||(!bursts.length&&fireTime>.25)){fireTime=0;if(bursts.length<2)newBurst();}for(var i=bursts.length-1;i>=0;i--){var b=bursts[i];b.age+=dt;for(var j=0;j<b.p.length;j++){var p=b.p[j];if(b.age>p.life)continue;var old=project(p);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(10,p.z+p.vz*dt);p.vx*=Math.pow(.76,dt);p.vy+=33*dt;p.vz*=Math.pow(.76,dt);var a=project(p);ctx.globalAlpha=Math.pow(1-b.age/p.life,1.4)*.78;ctx.strokeStyle=b.color;ctx.lineWidth=Math.max(.65,p.r*a.k);ctx.beginPath();ctx.moveTo(old.x,old.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.globalAlpha*=.7;ctx.fillStyle="#fff0ca";ctx.beginPath();ctx.arc(a.x,a.y,Math.max(.5,p.r*a.k*.55),0,6.28);ctx.fill();}if(b.age>3.25)bursts.splice(i,1);}ctx.globalAlpha=1;}
  var raf=w.requestAnimationFrame||function(fn){return w.setTimeout(function(){fn(Date.now());},33);};
  function frame(ms){raf(frame);if(d.hidden){last=null;return;}if(lastDraw>=0&&ms-lastDraw<1000/profile.fps-2)return;
   var delta=last===null?1/profile.fps:Math.max(.001,(ms-last)/1000),dt=Math.min(.08,delta);last=ms;lastDraw=ms;elapsed+=dt;quality(delta,elapsed);var s=scene()||{};
   if(s.weather!==kindLast){kindLast=s.weather;for(var j=0;j<pts.length;j++)spawn(pts[j],true);}
   ctx.clearRect(0,0,W,H);atmospheric(s,elapsed);precipitation(s,dt,elapsed);
   if(s.effect==="fireworks"&&s.light==="night"){fireworks(dt,elapsed);}else{bursts=[];fireTime=0;}previousEvent=s.effect;ctx.globalAlpha=1;
  }raf(frame);
 };
})(window,document);
