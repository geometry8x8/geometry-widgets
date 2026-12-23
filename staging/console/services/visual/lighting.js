(function(w){"use strict";
 function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
 function mix(a,b,t){var o={};Object.keys(a).forEach(function(k){o[k]=a[k]+(b[k]-a[k])*t;});return o;}
 function calculate(s,a,c,pinned,exact,azimuth,override){
  a=a||{};var h=s.elevation,p=s.phase,tw=p==="sunset"?"sunset":"dawn",q=c.phase,grade;
  if(override)grade=mix(q[p],q[p],0);
  else if(h< -6)grade=mix(q.night,q.night,0);
  else if(h<0)grade=mix(q.night,q[tw],clamp((h+6)/6,0,1));
  else if(h<12)grade=mix(q[tw],q.day,clamp(h/12,0,1));
  else grade=mix(q.day,q.day,0);
  var cloud=typeof a.cloud==="number"?clamp(a.cloud/100,0,1):0,fog=typeof a.fog==="number"?clamp(a.fog/100,0,1):0;
  var exposure=grade.exposure*(1-cloud*c.cloudExposureLoss-fog*c.fogExposureLoss);
  // Preserve illuminated original holiday photograph, not a fabricated daytime photograph.
  if(pinned)exposure=Math.max(c.pinnedNightExposureFloor,Math.min(1.04,exposure));
  if(exact)exposure=1-cloud*c.cloudExposureLoss*.55;
  var saturation=exact?1:grade.saturation*(1-cloud*.14),warmth=exact?0:grade.warmth*(1-cloud*.7),bearing=typeof azimuth==="number"?(s.azimuth-azimuth)*Math.PI/180:null;
  var x=bearing===null?(p==="sunset"?.82:.18):clamp(.5-Math.sin(bearing)*.38,.12,.88);
  return {exposure:clamp(exposure,.2,1.12),saturation:clamp(saturation,.45,1.2),warmth:warmth,glow:grade.glow*(1-cloud)*(1-fog),x:x,y:clamp(.32-h*.003,.12,.45),particleTint:p==="night"?"#c5d9f5":p==="dawn"||p==="sunset"?"#fff0dc":"#e5f2ff",cloud:cloud,fog:fog};
 }
 w.DCELighting={calculate:calculate};
})(window);
