(function(w){"use strict";
 function inside(x,y,pts){var odd=false;for(var i=0,j=pts.length-1;i<pts.length;j=i++){var a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])odd=!odd;}return odd;}
 function build(profile,view){
  if(!profile||!profile.regions||!profile.width||!profile.height)return null;
  var W=view.width,H=view.height,gw=112,gh=288,arr=new Uint16Array(gw*gh),scale=Math.max(W/profile.width,H/profile.height),iw=profile.width*scale,ih=profile.height*scale,fx=view.focus&&view.focus[0]!==undefined?view.focus[0]:.5,fy=view.focus&&view.focus[1]!==undefined?view.focus[1]:.5,ox=(W-iw)*fx,oy=(H-ih)*fy,zoom=view.zoom||1,shift=view.shift||0;
  var regions=profile.regions.filter(function(r){return r.points&&r.points.length>=3&&r.z>0&&r.z<2000;}).map(function(r){var xs=r.points.map(function(p){return p[0];}),ys=r.points.map(function(p){return p[1];});return {z:r.z,points:r.points,minX:Math.min.apply(null,xs),maxX:Math.max.apply(null,xs),minY:Math.min.apply(null,ys),maxY:Math.max.apply(null,ys)};});
  for(var j=0;j<gh;j++){var sy=((j+.5)*H/gh-shift)/zoom,y=(sy-oy)/ih;for(var i=0;i<gw;i++){var sx=((i+.5)*W/gw-W/2)/zoom+W/2,x=(sx-ox)/iw,z=2000;
   if(x>=0&&x<=1&&y>=0&&y<=1)for(var k=0;k<regions.length;k++){var r=regions[k];if(r.z<z&&x>=r.minX&&x<=r.maxX&&y>=r.minY&&y<=r.maxY&&inside(x,y,r.points))z=r.z;}
   arr[j*gw+i]=z;
  }}
  return {grid:arr,cols:gw,rows:gh,width:W,height:H};
 }
 function sample(field,x,y){if(!field||x<0||y<0||x>=field.width||y>=field.height)return 2000;return field.grid[Math.floor(y/field.height*field.rows)*field.cols+Math.floor(x/field.width*field.cols)];}
 function visibility(field,x,y,z){var cutoff=sample(field,x,y);if(cutoff>=2000)return 1;return Math.max(0,Math.min(1,(cutoff-z+35)/70));}
 function debug(ctx,field){if(!field)return;var colors=["#e26944","#eda34f","#79b692","#6284d0"];ctx.save();ctx.globalAlpha=.28;var cw=field.width/field.cols,ch=field.height/field.rows;for(var y=0;y<field.rows;y++){var last=2000,start=0;for(var x=0;x<=field.cols;x++){var val=x<field.cols?field.grid[y*field.cols+x]:2000;if(val!==last){if(last<2000){ctx.fillStyle=colors[last<200?0:last<400?1:last<700?2:3];ctx.fillRect(start*cw,y*ch,(x-start)*cw,ch);}start=x;last=val;}}}ctx.restore();}
 w.DCEDepth={build:build,sample:sample,visibility:visibility,debug:debug};
})(window);
