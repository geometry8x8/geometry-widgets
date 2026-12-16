# MET Norway gateway — alpha, not deployed
Node.js 20+. Set MET_USER_AGENT with actual company contact, DCE_LOCATIONS JSON array of registered {lat,lon,alt}, DCE_ORIGIN, DCE_CACHE_DIR (persistent disk), PORT. Place behind HTTPS and rate limiting. Single persistent instance; do not scale replicas without shared cache. Set config/atmosphere.json weatherGateway to deployed HTTPS base. No direct provider requests from LED devices.
Before activation check current product caching rules, identify application, and verify attribution. This alpha uses conservative minimum one-hour cache plus Expires and conditional Last-Modified. Daily min/max are approximate sampled model values (not official daily extrema).
https://docs.api.met.no/doc/TermsOfService · https://creativecommons.org/licenses/by/4.0/

0.3: uses /complete, preserves symbol_code, normalizes period precipitation to mm/h, includes optional cloud layer/fog/wind fields. Some global forecast variables are unavailable. Cache rules unchanged. No hail or dust inference. See https://docs.api.met.no/doc/locationforecast/datamodel.html and https://docs.api.met.no/doc/ForecastJSON.html.
