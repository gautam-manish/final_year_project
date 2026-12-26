# Decisions

Where the project differs from [the specification](spec.md), or fills a gap in it.

## Server and data

- **`active` on customers, vehicles and parts.** The spec gives it only to users and services,
  but asks that records in use are switched off instead of deleted. These need it too.
- **`diagnosisPrice` setting.** The spec bills a diagnosis but gives it no price. It is now a
  setting (NPR 300), copied to each diagnosis job.
- **No `ADJUST` stock movement.** The spec lists it but has no screen or address that makes
  one, so there is no code for it. A stock correction screen is in [ideas](ideas.md).
- **Stock is counted in whole units** (pieces, litres, sets).
- **`GET /api/skills` added**, so the service and diagnosis forms can offer the skills.
- **`PUT` changes only the fields sent**, so a single switch such as "on duty" is one small request.
- **One set of demo passwords in `server/.env`**: one for the manager, one for both mechanics.
