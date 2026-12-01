# CIVORA

CIVORA connects students and residents to public services in India. National services cover NSP scholarships, FSSAI recalls and CPGRAMS. Local coverage starts with Delhi. The service pages and Source notes identify the publisher and scope.

Run `node test.cjs` for workflow checks. Build the deployment with `python3 scripts/build-worker.py`. The Sites Worker serves the browser files and two read-only, fixed-source endpoints. Opening the HTML locally provides the directory but requires the Worker for live feeds.

## Data operations

- /api/notices reads the announcements section of the NSP homepage. The parser fails closed on an empty or changed section. It displays the publisher's text as plain text.
- /api/weather reads current modeled temperature and apparent temperature from Open-Meteo for central Delhi. The page includes the model time in IST and links to IMD. Review Open-Meteo licensing before commercial use.
- Successful responses can be cached for 15 minutes. Upstream failures return HTTP 503 and the interface offers a first-party fallback.
- Lift access points are sourced from the DMRC accessibility document. Operation requires independent confirmation. Use DMRC helpline 155370 or the operator’s Digital Feedback Book.
- FoSCoS is the authoritative Indian recall lookup. There is no local negative-match or safety determination.

## Provider directories

/api/schemes reads the public NSP scheme listing with its published stage-specific dates and specifications. /api/water queries public drinking-water nodes in the Delhi bounding box through Overpass, capped at 150 nodes and excluding explicitly private or prohibited access. Results attribute OpenStreetMap contributors. Coordinates establish mapped locations only. Both pages render a dated source snapshot immediately and replace it when the provider check succeeds. Station search uses 119 complete, single-row records extracted from the DMRC published access guide. It is a historical infrastructure guide, not an outage feed. CPGRAMS sign-in and status actions and FoSCoS recall searches continue at their official sites.

## Regional guide

The public guide opens from the homepage and supports direct links to guide.html#places, #online and #notices. The December 2026 place collection contains transit coordinates from Delhi Open Transit Data, a bounded OpenStreetMap extract, and named agency and tourism destinations. Transit records include separate boarding points and stops beyond the Delhi boundary. The nearest metro is an approximate geographic match. User coordinates are used in memory for optional distance sorting. Official service destinations handle authentication, eligibility, application submission and status.

The Worker serves /api/board/{topic} for an allowlist of Delhi publishers and the national PIB feed. Successful reads are cached for 15 minutes. The client uses a dated saved edition when a publisher is unavailable and links to the publisher archive. Dates are displayed only when the publisher supplies them. Place and service directories are bundled editions and require a release to refresh.
