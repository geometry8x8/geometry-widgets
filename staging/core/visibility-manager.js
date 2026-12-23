/* Visibility-driven lifecycle, independent of the dashboard framework. */
(function(w,d){"use strict";
function create(mount,options){options=options||{};var entries=new Map(),closed=false,scheduled=false;
function stop(e){e.generation++;if(e.controller)e.controller.abort();e.controller=null;if(e.instance){e.instance.dispose();e.instance=null;}e.pending=false;}
function reconcile(){scheduled=false;if(closed)return;var visible=[];entries.forEach(function(e){if(e.visible&&!d.hidden)visible.push(e);else if(e.instance||e.pending)stop(e);});
visible.forEach(function(e){if(e.instance||e.pending||e.failed)return;e.pending=true;var g=++e.generation;e.controller=new AbortController();Promise.resolve().then(function(){if(e.generation!==g)return null;return mount(e.host,e.config,e.controller.signal);}).then(function(instance){if(e.generation!==g||closed){if(instance)instance.dispose();return;}e.pending=false;e.instance=instance;},function(err){if(e.generation===g){e.pending=false;e.failed=true;if(options.onError)options.onError(e.host,err);}});});}
function schedule(){if(!scheduled&&!closed){scheduled=true;Promise.resolve().then(reconcile);}}
var observer=new IntersectionObserver(function(items){items.forEach(function(i){var e=entries.get(i.target);if(e){e.visible=i.isIntersecting&&i.intersectionRatio>0;if(!e.visible)e.failed=false;}});schedule();},{rootMargin:options.rootMargin||"0px",threshold:[0,Number.EPSILON]});
d.addEventListener("visibilitychange",schedule);
return {add:function(host,config){if(closed||entries.has(host))return;entries.set(host,{host:host,config:config,visible:false,generation:0});observer.observe(host);},remove:function(host){var e=entries.get(host);if(!e)return;observer.unobserve(host);stop(e);entries.delete(host);schedule();},dispose:function(){closed=true;observer.disconnect();d.removeEventListener("visibilitychange",schedule);entries.forEach(stop);entries.clear();},inspect:function(){return Array.from(entries.values()).filter(function(e){return e.instance;}).map(function(e){try{return e.instance.inspect();}catch(err){return {error:String(err)};}});},stats:function(){var all=Array.from(entries.values());return {registered:all.length,active:all.filter(function(e){return !!e.instance;}).length,pending:all.filter(function(e){return e.pending;}).length};}};
}w.DCEVisibility={create:create};
})(window,document);
