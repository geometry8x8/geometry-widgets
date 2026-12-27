/* Shared, bounded, in-memory configuration transport. */
(function(w){"use strict";
function create(limit){var entries=new Map(),closed=false;limit=limit||48;
function prune(){for(var pair of entries){if(entries.size<=limit)break;if(pair[1].ready)entries.delete(pair[0]);}}
function json(path,release,callback){if(closed)return function(){};var u=new URL(path,w.location.href);u.searchParams.set("v",release);var key=u.href,e=entries.get(key);
if(e&&e.ready){callback(e.value);return function(){};}
if(!e){e={listeners:new Set(),controller:new AbortController(),ready:false};entries.set(key,e);var current=e;
var timer=w.setTimeout(function(){current.controller.abort();},5000);
fetch(key,{signal:current.controller.signal,cache:"default"}).then(function(r){if(!r.ok)throw Error("HTTP "+r.status);return r.json();}).then(function(v){finish(v);},function(){finish(null);});
function finish(v){w.clearTimeout(timer);if(entries.get(key)!==current)return;if(v!==null){current.ready=true;current.value=v;}else entries.delete(key);var listeners=Array.from(current.listeners);current.listeners.clear();prune();listeners.forEach(function(fn){try{fn(v);}catch(err){console.error(err);}});}
}
e.listeners.add(callback);return function(){e.listeners.delete(callback);if(!e.ready&&!e.listeners.size&&entries.get(key)===e){entries.delete(key);e.controller.abort();}};
}
return {json:json,dispose:function(){closed=true;entries.forEach(function(e){e.listeners.clear();if(!e.ready)e.controller.abort();});entries.clear();},stats:function(){return {entries:entries.size,pending:Array.from(entries.values()).filter(function(e){return !e.ready;}).length};}};
}w.DCEResources={create:create};
})(window);
