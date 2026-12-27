(function(w,d){"use strict";
 function create(W,H,scale,depthAPI){
  var cw=Math.max(1,Math.round(W*scale)),ch=Math.max(1,Math.round(H*scale)),layer=d.createElement("canvas");layer.width=cw;layer.height=ch;var lc=layer.getContext("2d"),field=null,masks={};
  function mask(f,z){
   if(field!==f){field=f;masks={};}var key=String(z);if(masks[key])return masks[key];
   var m=d.createElement("canvas");m.width=f.cols;m.height=f.rows;var c=m.getContext("2d"),im=c.createImageData(f.cols,f.rows);
   for(var i=0;i<f.grid.length;i++){var v=f.grid[i];im.data[i*4+3]=v>=2000?255:Math.round(255*Math.max(0,Math.min(1,(v-z+35)/70)));}
   c.putImageData(im,0,0);masks[key]=m;return m;
  }
  function draw(ctx,texture,x,y,width,height,alpha,f,z){
   if(alpha<=0)return;
   if(!f||!lc){ctx.globalAlpha=alpha;ctx.drawImage(texture,x,y,width,height);ctx.globalAlpha=1;return;}
   lc.globalCompositeOperation="source-over";lc.globalAlpha=1;lc.clearRect(0,0,cw,ch);lc.drawImage(texture,x*cw/W,y*ch/H,width*cw/W,height*ch/H);lc.globalCompositeOperation="destination-in";lc.drawImage(mask(f,z),0,0,cw,ch);lc.globalCompositeOperation="source-over";
   ctx.globalAlpha=alpha;ctx.drawImage(layer,0,0,W,H);ctx.globalAlpha=1;
  }
  return {draw:draw};
 }
 w.DCEVolume={create:create};
})(window,document);
