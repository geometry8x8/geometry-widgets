# GEOMETRY DCE — Dynamic Content Engine

v0.1.0 · HUIDU compatibility laboratory. Not a production advertising service.

## Deployment
Use a public test repository with no internal data. GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root). No build or external libraries required. `.nojekyll` disables Jekyll. Test URL: https://geometry8x8.github.io/geometry-widgets/widgets/diagnostics/

## Pilot
Use an isolated test controller or a maintenance window. HUIDU HTML area: X=0, Y=0, W=384, H=1152; desktop mode; no compensation/scaling; hold 30 seconds; refresh disabled for the first test. Do not replace the production program without preserving it. See [test protocol](docs/test-protocol.md).

The page uses ES5-style JavaScript, CSS, XHR and UTF-8. No API keys, real customer data or device identifiers. The external CORS probe makes one request per page load to the public GitHub API (`/zen`); a failure can also mean an API rate limit, DNS/TLS or network failure, not necessarily a CORS incompatibility. Do not deploy this probe to the whole network.

The clock uses device time with a fixed UTC+6 display. It does not independently verify the controller clock. The palette is diagnostic, not brand styling.
