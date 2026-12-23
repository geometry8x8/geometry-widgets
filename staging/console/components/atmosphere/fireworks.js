(function(w,d){"use strict";
 // Perspective XYZ particles; 2D Canvas compositor, no WebGL dependency.
 function create(ctx,W,H,cfg){
  var F=340,seed=1+Math.floor(Math.random()*2147483645),rockets=[],particles=[],smoke=[],glows=[],next=0,elapsed=0,serial=0,stats={active:0,rockets:0,bursts:0,totalBursts:0,phase:"off",types:{},peak:0},palettes=[
   ["#ffb951","#ffe4a2","#fff6d9"],["#ff658c","#ffadc4","#ffecf2"],["#68b9ff","#a9dcff","#edfaff"],["#c99aff","#f0caff","#fff0ff"],["#68efb3","#c3ffda","#f4fff5"],["#ffb45e","#ffcba3","#fff2d7"]
  ],types=["chrysanthemum","peony","willow","ring","palm","double","crackle","fan","cascade","comet"],textures=[],fogTex;
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647;}
  function range(a,b){return a+(b-a)*rnd();}
  function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
  function texture(color){var c=d.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d"),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"#ffffff");r.addColorStop(.12,color);r.addColorStop(.34,color+"66");r.addColorStop(1,color+"00");g.fillStyle=r;g.fillRect(0,0,64,64);return c;}
  for(var i=0;i<palettes.length;i++)textures.push(texture(palettes[i][0]));
  fogTex=texture("#8793af");
  function projected(x,y,z,out){var k=F/(F+Math.max(10,z));out.x=W/2+x*k;out.y=H/2+y*k;out.k=k;return out;}
  function world(x,y,z){var k=F/(F+z);return {x:(x-W/2)/k,y:(y-H/2)/k,z:z};}
  var a={},b={},c={};
  function opacity(state,x,y,z){
   if(x< -30||x>W+30||y<0||y>H)return 0;
   // Text remains in foreground: gently attenuate effects in header and forecast areas.
   var band=clamp((y-H*.24)/(H*.12),0,1)*clamp((H*.82-y)/(H*.12),0,1);
   return band*(w.DCEDepth&&state.depth?w.DCEDepth.visibility(state.depth,x,y,z):1);
  }
  function glow(x,y,z,palette,size,life,alpha){if(glows.length>=18)glows.shift();glows.push({x:x,y:y,z:z,palette:palette,size:size,life:life,age:0,alpha:alpha});}
  function plume(x,y,z,palette,size){if(smoke.length>=16)smoke.shift();smoke.push({x:x,y:y,z:z,palette:palette,size:size,age:0,life:range(3.5,6),vx:range(-9,9)});}
  function addSpark(x,y,z,vx,vy,vz,palette,kind,size,life,secondary,limit,delay){
   if(particles.length>=limit)return;
   particles.push({x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,palette:palette,kind:kind,size:size,life:life,age:0,phase:range(0,6.283),secondary:secondary,delay:delay||0});
  }
  function explode(r,profile,scale){
   var type=r.type,palette=r.palette,limit=profile.particles,count=Math.min(Math.floor(profile.perBurst*scale),limit-particles.length),radius=r.radius,phase=range(0,6.283),tilt=range(-.85,.85),ct=Math.cos(tilt),st=Math.sin(tilt);
   stats.totalBursts++;stats.types[type]=(stats.types[type]||0)+1;
   glow(r.x,r.y,r.z,palette,Math.min(140,radius*.85),.8,.42);plume(r.x,r.y,r.z,palette,radius*.85);
   for(var i=0;i<count;i++){
    var u=1-2*(i+.5)/Math.max(1,count),angle=i*2.39996323+phase,rr=Math.sqrt(Math.max(0,1-u*u)),vx=Math.cos(angle)*rr,vy=u,vz=Math.sin(angle)*rr,mag=radius*range(.75,1.23),kind=type,life=range(2,3.4),size=range(.65,1.35),secondary=false,delay=0;
    if(type==="ring"){angle=i*6.283/count+phase;vx=Math.cos(angle);vy=Math.sin(angle)*ct;vz=Math.sin(angle)*st;mag=radius*range(.95,1.05);}
    else if(type==="willow"||type==="cascade"){mag*=.81;vy=vy*.65-.21;life=range(3,4.8);size*=.85;}
    else if(type==="palm"){angle=phase+Math.floor(i%12)*6.283/12+range(-.06,.06);vx=Math.cos(angle)*.8;vz=Math.sin(angle)*.8;vy=range(-.65,.05);mag*=1.15;life=range(2.8,4);}
    else if(type==="fan"){angle=-Math.PI*.93+(i%11)/10*Math.PI*.86+range(-.035,.035);vx=Math.cos(angle);vy=Math.sin(angle);vz=range(-.35,.35);mag*=.95;}
    else if(type==="double"){if(i%3===0){mag*=.48;delay=.13;palette=(r.palette+2)%palettes.length;}else palette=r.palette;}
    else if(type==="crackle"){secondary=i%11===0;life=range(1.6,2.6);}
    else if(type==="comet"){mag*=1.3;life=range(2.5,4);size*=1.25;}
    else if(type==="peony"){mag=radius*range(.91,1.09);life=range(1.9,2.9);}
    addSpark(r.x,r.y,r.z,vx*mag,vy*mag,vz*mag,palette,kind,size,life,secondary,limit,delay);
   }
  }
  function launch(profile,immediate){
   if(rockets.length>=profile.rockets)return;
   var type=types[serial++%types.length],side=serial%2===0?-1:1;
   // Side lobes frame the tree; central bursts occupy the open sky.
   var sx=serial%3===0?W*range(.32,.68):W*(side<0?range(.13,.39):range(.61,.87)),
       sy=H*range(.34,.52),z=range(320,780),end=world(sx,sy,z),start=world(W*(side<0?range(.08,.30):range(.70,.92)),H*.69,z+45),radius=range(150,285)*(F+z)/F*.72;
   var r={x:end.x,y:end.y,z:end.z,from:start,age:0,duration:range(.55,.95),radius:radius,palette:Math.floor(rnd()*palettes.length),type:type};
   if(immediate){explode(r,profile,.85);return;}rockets.push(r);
  }
  function sparkDraw(p,state,dt){
   p.age+=dt;if(p.age<p.delay)return true;var age=p.age-p.delay;if(age>=p.life)return false;
   var drag=Math.pow(p.kind==="willow"||p.kind==="cascade"?.68:.76,dt),gravity=p.kind==="willow"||p.kind==="cascade"?65:39;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=clamp(p.z+p.vz*dt,40,1500);p.vx*=drag;p.vy=p.vy*drag+gravity*dt;p.vz*=drag;
   if(p.secondary&&age>p.life*.63){p.secondary=false;for(var j=0;j<5;j++){var phi=range(0,6.283),vv=range(15,55);addSpark(p.x,p.y,p.z,Math.cos(phi)*vv,p.vy*.35+Math.sin(phi)*vv,range(-40,40),p.palette,"crackle-child",.55,range(.4,.95),false,profileNow.particles,0);}}
   projected(p.x,p.y,p.z,a);var vis=opacity(state,a.x,a.y,p.z);if(vis<=0)return true;
   var fade=Math.pow(Math.max(0,1-age/p.life),.85),twinkle=p.kind==="crackle-child"? .55+.45*Math.sin(age*9+p.phase)*Math.sin(age*9+p.phase):.82+.18*Math.sin(p.phase+age*2),alpha=vis*fade*twinkle;
   var tail=p.kind==="willow"||p.kind==="cascade"?.24:p.kind==="peony"?.065:.16;
   projected(p.x-p.vx*tail,p.y-p.vy*tail,p.z-p.vz*tail,b);
   var palette=palettes[p.palette];ctx.globalAlpha=alpha*.70;ctx.strokeStyle=palette[0];ctx.lineWidth=clamp(p.size*a.k*2.9,.6,2.7);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(a.x,a.y);ctx.stroke();
   projected(p.x-p.vx*tail*.40,p.y-p.vy*tail*.40,p.z-p.vz*tail*.40,c);
   ctx.globalAlpha=alpha*.86;ctx.strokeStyle=palette[1];ctx.lineWidth=clamp(p.size*a.k*1.55,.55,1.65);ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(a.x,a.y);ctx.stroke();
   ctx.globalAlpha=alpha;ctx.fillStyle=palette[2];var sz=clamp(p.size*a.k*1.7,.65,1.9);ctx.fillRect(a.x-sz/2,a.y-sz/2,sz,sz);
   return true;
  }
  var profileNow;
  function reset(){rockets.length=particles.length=smoke.length=glows.length=0;next=0;elapsed=0;stats.active=stats.rockets=stats.bursts=0;stats.phase="off";}
  function draw(dt,state,quality){
   var profile=cfg.profiles[quality]||cfg.profiles.lite;profileNow=profile;
   var minute=typeof state.fireworksMinute==="number"?state.fireworksMinute:0,phase=minute<5?"finale":minute<20?"celebration":"encore",pace=cfg.phases[phase],oldLength=particles.length;stats.phase=phase;
   if(particles.length>profile.particles)particles.length=profile.particles;
   if(rockets.length>profile.rockets)rockets.length=profile.rockets;
   elapsed+=dt;next-=dt;
   if(elapsed<=dt+.00001){launch(profile,true);launch(profile,false);next=.20;}
   else if(next<=0){var count=Math.min(profile.rockets,pace.volley+(Math.sin(elapsed*.57)> .65?1:0));for(var q=0;q<count;q++)launch(profile,false);next=range(pace.interval[0],pace.interval[1])*profile.intervalScale;}
   ctx.save();ctx.globalCompositeOperation="source-over";
   for(var i=smoke.length-1;i>=0;i--){var s=smoke[i];s.age+=dt;s.x+=s.vx*dt;s.y-=6*dt;if(s.age>=s.life){smoke.splice(i,1);continue;}projected(s.x,s.y,s.z,a);var vis=opacity(state,a.x,a.y,s.z),sz=s.size*a.k*(.85+s.age*.19);ctx.globalAlpha=vis*.12*(1-s.age/s.life);ctx.drawImage(fogTex,a.x-sz,a.y-sz*.56,sz*2,sz*1.12);}
   // Local, smooth glows only; no full-frame flashes or strobe.
   for(i=glows.length-1;i>=0;i--){var g=glows[i];g.age+=dt;if(g.age>=g.life){glows.splice(i,1);continue;}projected(g.x,g.y,g.z,a);var size=g.size*a.k*(1+g.age*.4),op=opacity(state,a.x,a.y,g.z);ctx.globalAlpha=op*g.alpha*Math.pow(1-g.age/g.life,2);ctx.drawImage(textures[g.palette],a.x-size,a.y-size,size*2,size*2);}
   for(i=rockets.length-1;i>=0;i--){var r=rockets[i];r.age+=dt;var t=Math.min(1,r.age/r.duration),ease=1-Math.pow(1-t,1.25),prev=Math.max(0,ease-.13);if(t>=1){rockets.splice(i,1);explode(r,profile,1);continue;}
    projected(r.from.x+(r.x-r.from.x)*ease,r.from.y+(r.y-r.from.y)*ease,r.from.z+(r.z-r.from.z)*ease,a);
    projected(r.from.x+(r.x-r.from.x)*prev,r.from.y+(r.y-r.from.y)*prev,r.from.z+(r.z-r.from.z)*prev,b);
    ctx.globalAlpha=opacity(state,a.x,a.y,r.z)*.9;ctx.strokeStyle="#ffe0a3";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.drawImage(textures[r.palette],a.x-10,a.y-10,20,20);
   }
   // Stable compaction rather than splicing each expired spark.
   var n=particles.length,write=0;for(i=0;i<n;i++)if(sparkDraw(particles[i],state,dt))particles[write++]=particles[i];
   for(i=n;i<particles.length;i++)particles[write++]=particles[i];particles.length=write;
   ctx.restore();ctx.globalAlpha=1;stats.active=particles.length;stats.rockets=rockets.length;stats.bursts=glows.length;stats.peak=Math.max(stats.peak,particles.length);
  }
  return {draw:draw,reset:reset,stats:function(){return stats;}};
 }
 w.DCEFireworks={create:create};
})(window,document);
