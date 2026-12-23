(function(w){"use strict";
function create(){var groups=new Map(),closed=false;
function time(fn,options){if(closed)throw Error("Services disposed");var key=JSON.stringify(options||{}),g=groups.get(key);if(!g){g={listeners:new Set(),client:null};groups.set(key,g);g.client=w.DCETime(function(ms){Array.from(g.listeners).forEach(function(f){try{f(ms);}catch(e){console.error(e);}});},options);}g.listeners.add(fn);var dead=false;function now(){return dead?null:g.client();}now.stats=function(){return g.client.stats();};now.dispose=function(){if(dead)return;dead=true;g.listeners.delete(fn);if(!g.listeners.size){g.client.dispose();groups.delete(key);}};return now;}
return {time:time,dispose:function(){closed=true;groups.forEach(function(g){g.listeners.clear();g.client.dispose();});groups.clear();},stats:function(){return {timeSources:groups.size,timeSubscribers:Array.from(groups.values()).reduce(function(n,g){return n+g.listeners.size;},0)};}};
}w.DCESharedServices={create:create};
})(window);