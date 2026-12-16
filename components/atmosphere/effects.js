(function effects(w,d){
 "use strict";
 w.DCEEffects=function(canvas,scene,cfg,requested){
  var ctx=canvas.getContext("2d");if(!ctx)return;
  var W=canvas.width,H=canvas.height,F=340,seed=19,profiles=cfg.profiles,order=["lite","cinematic","max"],level=Math.max(0,order.indexOf(requested||cfg.defaultProfile)),ceiling=level;
  var profile=profiles[order[level]],pts=[],sprites=[],mist=[],dustMist=[],stars=[],bursts=[],last=null,lastDraw=-1,measure=0,frames=0,slow=0,good=0,fireTime=0,previousEvent="",elapsed=0,kindLast="",due=null,glowKey="",glowGradient=null,stats={fps:0,quality:order[level],frameMs:0,frames:0,particles:0,layers:0};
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
  for(i=0;i<4;i++){var dc=make(224,96),dg=dc.getContext("2d");dg.drawImage(mist[i],0,0);dg.globalCompositeOperation="source-in";dg.fillStyle="#c8a77c";dg.fillRect(0,0,224,96);dustMist.push(dc);}
  var volume=cfg.volume&&cfg.volume.enabled&&w.DCEVolume?w.DCEVolume.create(W,H,cfg.volume.scale,w.DCEDepth):null;
  function visibility(state,x,y,z){return w.DCEDepth&&state.depth?w.DCEDepth.visibility(state.depth,x,y,z):1;}
  function project(p,out){var k=F/(F+p.z);out=out||{};out.x=W/2+p.x*k;out.y=H/2+p.y*k;out.k=k;return out;}var projected={};
  function spawn(p,initial){p.z=range(20,1100);var k=F/(F+p.z);p.x=range(-W*.62/k,W*.62/k);p.y=initial?range(-H*.59/k,H*.59/k):(-H*.60/k);p.v=range(35,100);p.r=range(3,10);p.spin=range(-1.5,1.5);p.angle=range(0,6.28);p.phase=range(0,6.28);p.shape=Math.floor(rnd()*4);p.alpha=range(.32,.9);}
  for(i=0;i<profiles.max.rain;i++){var p={};spawn(p,true);pts.push(p);}
  for(i=0;i<50;i++)stars.push({x:range(10,W-10),y:range(12,H*.44),r:range(.5,1.6),p:range(0,6.28)});
  function quality(delta,t){measure+=delta;frames++;if(measure<2)return;var fps=frames/measure;stats.fps=Math.round(fps*10)/10;measure=0;frames=0;if(!cfg.adaptive)return;
   if(fps<profile.fps*.74){slow++;good=0;}else if(fps>profile.fps*.92){good++;slow=0;}else{slow=0;good=0;}
   if(slow>=2&&level>0){level--;slow=0;good=0;}else if(good>=8&&level<ceiling){level++;good=0;slow=0;}profile=profiles[order[level]];stats.quality=order[level];canvas.setAttribute("data-quality",order[level]);}
  canvas.setAttribute("data-quality",order[level]);
  function atmospheric(state,t){
   var a=state.atmosphere||{},kind=state.weather,night=state.light==="night",dust=/dust|sandstorm/.test(kind),fog=kind==="fog"||a.fog>10||dust,cloud=typeof a.cloud==="number"?a.cloud:(/cloud|rain|thunder|sleet|snow/.test(kind)?75:0),overcast=cloud>45||a.thunder,n=profile.layers;
   if(night&&(kind==="clear"||kind==="fair")&&cloud<40){for(var j=0;j<stars.length;j++){var s=stars[j],vis=visibility(state,s.x,s.y,1900);if(vis<=0)continue;ctx.globalAlpha=(.3+.35*(.5+.5*Math.sin(t*.67+s.p)))*vis;ctx.fillStyle="#e2f0ff";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.28);ctx.fill();}}
   var light=state.lighting||{},settings=cfg.volume||{},cloudDepths=settings.cloudDepths||[1600,1050,620],fogDepths=settings.fogDepths||[850,490,240,100];
   function layer(tex,x,y,wi,he,alpha,z){if(volume)volume.draw(ctx,tex,x,y,wi,he,alpha,state.depth,z);else{ctx.globalAlpha=alpha;ctx.drawImage(tex,x,y,wi,he);ctx.globalAlpha=1;}}
   // Render high, middle, low clouds first; near fog last. No full-resolution pixel reads per frame.
   var cn=cloud>0?Math.min(n-(fog?1:0),3):0,fn=fog?Math.min(4,Math.max(1,n-cn)):0;stats.layers=cn+fn;
   for(j=0;j<cn;j++){var ix=cn===1?1:Math.round(j*2/(cn-1)),near=ix/2,width=510+near*280,yy=H*(.06+near*.25),xx=(W-width)*.5+Math.sin(t*(.025+near*.024)+j*2.1)*(24+near*58),fraction=a.cloudLayers&&a.cloudLayers[2-ix],density=typeof fraction==="number"?fraction/100:cloud/100;
    layer(mist[j%4],xx,yy,width,135+near*115,.24*density*(night?.75:1),cloudDepths[ix]);}
   for(j=0;j<fn;j++){var index=fn===1?2:Math.round(j*3/(fn-1)),fnear=index/3,fw=560+fnear*300,fy=H*(.37+fnear*.35),fx=(W-fw)*.5+Math.sin(t*(.032+fnear*.033)+j*1.7)*(35+fnear*65),fd=typeof a.fog==="number"?a.fog/100:.65;
    layer((dust?dustMist:mist)[j%4],fx,fy,fw,190+fnear*110,.44*clamp(fd,0,1)*(night?.82:1),fogDepths[index]);}
   if(a.thunder){ctx.globalAlpha=.12;ctx.fillStyle="#101c35";ctx.fillRect(0,0,W,H*.68);ctx.globalAlpha=1;}
   if(!night&&!fog&&!overcast&&(light.glow||0)>.005){
    var sx=Math.round(W*(light.x===undefined?.5:light.x)/4)*4,sy=Math.round(H*(light.y===undefined?.25:light.y)/4)*4,gval=Math.round(light.glow*100)/100,gkey=sx+"|"+sy+"|"+gval;if(gkey!==glowKey||!glowGradient){glowKey=gkey;glowGradient=ctx.createRadialGradient(sx,sy,4,sx,sy,W*.85);glowGradient.addColorStop(0,"rgba(255,220,170,"+gval+")");glowGradient.addColorStop(.35,"rgba(255,192,130,"+(gval*.45)+")");glowGradient.addColorStop(1,"rgba(255,184,122,0)");}ctx.globalAlpha=1;ctx.fillStyle=glowGradient;ctx.fillRect(0,0,W,H*.75);
   }ctx.globalAlpha=1;
  }
  function precipitation(state,dt,t){
   var a=state.atmosphere||{},kind=state.weather,rain=/^(rain|drizzle|freezingrain)$/.test(kind),snow=/^(snow|sleet|snowgrains|blizzard)$/.test(kind),hail=kind==="hail",dust=/^(dust|sandstorm)$/.test(kind);
   stats.particles=0;if(!rain&&!snow&&!hail&&!dust)return;
   var density=typeof a.density==="number"?a.density:.62, pulse=a.shower?.75+.25*Math.sin(t*.62)+.13*Math.sin(t*1.37):1;
   var limit=Math.min(pts.length,Math.max(1,Math.round((rain||hail?profile.rain:profile.snow)*density*pulse))),wind=typeof a.windX==="number"?a.windX*14:0,depth=typeof a.windZ==="number"?a.windZ*4:0,sizeFactor=a.size||1,speed=a.speed||1;
   stats.particles=limit;if(kind==="blizzard")wind+=wind>=0?70:-70;
   for(var i=0;i<limit;i++){
    var p=pts[i],mix=kind==="sleet"&&i%3===0,isRain=rain||mix,grain=kind==="snowgrains",fall=isRain?(kind==="drizzle"?210+p.v*2:410+p.v*5):hail?550+p.v*4:dust?9+p.v*.12:p.v*(kind==="blizzard"?1.35:1);
    var gust=wind*(1+.16*Math.sin(t*.8+p.phase)),vx=gust+(dust?(wind>=0?75:-75):isRain?0:Math.sin(t*.9+p.phase)*21);
    p.y+=dt*fall*speed;p.x+=dt*vx;p.z-=dt*(depth+(isRain?8:4));p.angle+=dt*p.spin;
    var q=project(p,projected);
    if(p.z<8||p.z>1450||q.y>H+50||q.x< -100||q.x>W+100){spawn(p,false);continue;}
    var vis=visibility(state,q.x,q.y,p.z);if(vis<=0)continue;var size=(p.r+2)*q.k*sizeFactor,alpha=p.alpha*(.4+.6*q.k)*vis;ctx.globalAlpha=alpha;
    if(isRain){
     var length=(kind==="drizzle"?10+p.v*.17:19+p.v*.42)*q.k*sizeFactor,dx=vx/fall*length;
     ctx.strokeStyle=kind==="freezingrain"?"#def7ff":(state.lighting&&state.lighting.particleTint||"#e2efff");
     ctx.lineWidth=Math.max(.5,(kind==="drizzle"?.85:1.8)*q.k*sizeFactor);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(q.x-dx,q.y-length);ctx.lineTo(q.x,q.y);ctx.stroke();
    }else if(hail||grain||dust){
     var radius=Math.max(.6,size*(hail?.54:grain?.32:.28));ctx.fillStyle=dust?"#d3b287":hail?"#e3f0fc":"#edf7ff";ctx.beginPath();ctx.arc(q.x,q.y,radius,0,6.28);ctx.fill();
     if(hail&&radius>2){ctx.globalAlpha=alpha*.65;ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(q.x-radius*.28,q.y-radius*.33,radius*.34,0,6.28);ctx.fill();}
    }else{
     var tex=p.z<95&&i%3===0?sprites[4]:sprites[p.shape];size*=p.z<95?2.2:1.35;if(kind==="sleet")size*=.79;
     ctx.save();ctx.translate(q.x,q.y);ctx.rotate(p.angle);ctx.scale(.65+.35*Math.abs(Math.sin(t*.7+p.phase)),1);ctx.drawImage(tex,-size,-size,size*2,size*2);ctx.restore();
    }
   }ctx.globalAlpha=1;
  }
  function newBurst(){var center={x:range(-175,175),y:range(-490,-280),z:range(130,370)},color=["#ffd18d","#f8e6bf","#d4e8ff","#ffb4a6"][Math.floor(rnd()*4)],particles=[],n=profile.sparks;for(var i=0;i<n;i++){var u=range(-1,1),a=range(0,6.28),r=Math.sqrt(1-u*u),v=range(75,165);particles.push({x:center.x,y:center.y,z:center.z,vx:r*Math.cos(a)*v,vy:u*v,vz:r*Math.sin(a)*v,life:range(1.65,3.2),r:range(.8,2.2)});}bursts.push({p:particles,age:0,color:color});}
  function fireworks(dt,t,state){fireTime+=dt;if(fireTime>3.3||(!bursts.length&&fireTime>.25)){fireTime=0;if(bursts.length<2)newBurst();}for(var i=bursts.length-1;i>=0;i--){var b=bursts[i];b.age+=dt;for(var j=0;j<b.p.length;j++){var p=b.p[j];if(b.age>p.life)continue;var old=project(p);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(10,p.z+p.vz*dt);p.vx*=Math.pow(.76,dt);p.vy+=33*dt;p.vz*=Math.pow(.76,dt);var a=project(p);var vis=visibility(state,a.x,a.y,p.z);if(vis<=0)continue;ctx.globalAlpha=Math.pow(1-b.age/p.life,1.4)*.78*vis;ctx.strokeStyle=b.color;ctx.lineWidth=Math.max(.65,p.r*a.k);ctx.beginPath();ctx.moveTo(old.x,old.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.globalAlpha*=.7;ctx.fillStyle="#fff0ca";ctx.beginPath();ctx.arc(a.x,a.y,Math.max(.5,p.r*a.k*.55),0,6.28);ctx.fill();}if(b.age>3.25)bursts.splice(i,1);}ctx.globalAlpha=1;}
  var raf=w.requestAnimationFrame||function(fn){return w.setTimeout(function(){fn(Date.now());},33);};
  function frame(ms){raf(frame);if(d.hidden){last=null;due=null;measure=0;frames=0;slow=0;good=0;return;}var interval=1000/profile.fps;
   if(due!==null&&ms+1<due)return;
   if(due===null||ms-due>interval*2)due=ms+interval;else due+=interval;
   var delta=last===null?1/profile.fps:Math.max(.001,(ms-last)/1000),dt=Math.min(.08,delta);last=ms;lastDraw=ms;elapsed+=dt;var prior=level;quality(delta,elapsed);if(prior!==level)due=ms+1000/profile.fps;
   var s=scene()||{},start=w.performance&&w.performance.now?w.performance.now():null;
   if(s.weather!==kindLast){kindLast=s.weather;for(var j=0;j<pts.length;j++)spawn(pts[j],true);}
   ctx.clearRect(0,0,W,H);atmospheric(s,elapsed);precipitation(s,dt,elapsed);
   if(s.effect==="fireworks"&&s.light==="night"){fireworks(dt,elapsed,s);}else{if(bursts.length)bursts=[];fireTime=0;}if(s.depthDebug&&w.DCEDepth)w.DCEDepth.debug(ctx,s.depth);previousEvent=s.effect;ctx.globalAlpha=1;
   stats.frames++;if(start!==null)stats.frameMs=Math.round((w.performance.now()-start)*10)/10;
  }raf(frame);return {stats:function(){return stats;}};
 };
})(window,document);
