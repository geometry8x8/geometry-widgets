(function(w){"use strict";
 function safePath(p){return typeof p==="string"&&/^assets\/backgrounds\/[a-z0-9-]+\/[a-z0-9_./-]+\.(webp|jpg|jpeg|png)$/i.test(p)&&p.indexOf("..")<0;}
 function choose(catalog,ctx,random){
  if(!catalog||!Array.isArray(catalog.entries))return null;
  var items=catalog.entries.filter(function(a){return (a.region||catalog.region)===ctx.region;}).filter(function(a){return a.season===ctx.season&&safePath(a.path)&&(ctx.preview||a.approved===true);});
  if(ctx.id&&ctx.preview)items=items.filter(function(a){return a.id===ctx.id;});else items=items.filter(function(a){return a.geographyReview!=="required";});
  if(!items.length)return null;
  var exact=items.filter(function(a){return a.phase===ctx.light&&a.actualPhaseVerified===true;});
  if(exact.length)items=exact; // Approved day photographs may be graded for other solar phases.
  var a=items[Math.min(items.length-1,Math.max(0,Math.floor(random*items.length)))];
  var focus=ctx.countdown&&a.countdownFocus||a.focus||[.5,.5];
  return {id:a.id,path:a.path,author:a.author||"",license:a.license||"",licenseUrl:a.licenseUrl||"",source:a.sourceFile||a.source||"",focus:focus,actualPhase:a.actualPhaseVerified===true&&a.phase===ctx.light,depthMap:safePath(a.depthMap)?a.depthMap:null,foregroundMask:safePath(a.foregroundMask)?a.foregroundMask:null};
 }
 w.DCEVisual={choose:choose,safePath:safePath};
})(window);
