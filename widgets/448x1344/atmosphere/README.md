# Logo+ Atmosphere 0.2.1-alpha
448×1344, brand 448×192, main 448×1152. Cinematic effects iteration, not yet approved for broadcast.
Preview: ?preview=1&weather=snow&light=night&clock=segment (fixed illustrative weather/time, visibly marked). Weather: snow/rain/fog/cloud/clear; light: dawn/day/sunset/night. Runtime URL: ?lat=42.8746&lon=74.5698&alt=800&tz=Asia%2FBishkek&location=Бишкек&brand=geometriya&region=kgz. No demo data in runtime. Live weather requires deploying gateway, live images require asset approval. Source assets are provisional; two distinct scenes per group still pending. Day/night filters are interim. Other holiday definitions disabled until resources and dates approved. Clock and time engine independent. Existing 480x1200 widget unchanged.

## Visual effects
XYZ particle positions are projected onto Canvas 2D, with five cached snow sprites, layered procedural mist/clouds, twilight glow, and 3D spark trajectories for the annual midnight event. This is simulated depth, not WebGL or photographic video. quality=max (default), cinematic, lite. Adaptive downshift uses measured render cadence. No external graphics dependency for the particle effects. Actual HUIDU FPS not measured. Original Adilet segment contours retained, inactive polygons never rendered. Countdown composition uses an alternate crop of the provisional photo; forecast uses local day + abbreviated month dates (17 дек, 18 дек).
Preview only: ?preview=1&at=2026-12-31T18%3A15%3A00Z&light=night&weather=clear&quality=max&clock=segment. Live backgrounds remain gated on asset approval; weather gateway is not deployed.

## 0.2.1-alpha
Cache-busted scripts, CSS and local JSON; localized short dates are compatible with older dictionaries. Calendar countdown renders independently of the forecast. Regression tests cover both dictionary versions and January boundary.
