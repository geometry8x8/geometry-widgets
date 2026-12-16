# Weather Gateway 0.5.0-alpha — deployment candidate
Node 22, no runtime npm dependencies, single instance, persistent cache. Not deployed.
## Railway
Service from geometry8x8/geometry-widgets main, root /services/weather/gateway, Dockerfile. Attach persistent volume at /data and ensure UID 1000 can write. Set MET_USER_AGENT with real monitored company email or contact URL, DCE_LOCATIONS JSON list of approved coordinates (alt optional), DCE_CACHE_DIR=/data, DCE_ORIGIN=https://geometry8x8.github.io. Generate HTTPS domain. Single replica. Verify price and volume terms before creating paid resources.
## VPS
Copy .env.example to .env, replace contact and registered points. docker compose up -d --build. Terminate HTTPS and rate-limit at reverse proxy; local bind 127.0.0.1:8080. Server clock NTP synchronized. Persistent volume required.
## Activate
Check /healthz (liveness), /readyz (forecast readiness), /weather?lat=42.8746&lon=74.5698 (reference point only). Use Live Data Check to verify CORS. Only after successful live check set weatherGateway in config/atmosphere.json; register real Logo+ geo points. No fake weather in live mode. Existing time sources unchanged. Do not enable visual assets until rights approved. Cache respects Expires and conditional GET, serialized upstream and 429/403 backoff, prewarm, six-hour model freshness. MET data is modeled forecast, not measurements. https://docs.api.met.no/doc/TermsOfService and https://docs.api.met.no/doc/locationforecast/HowTO. See licenses/weather-data.md. npm test uses mock provider. CI builds Docker image, does not deploy.
