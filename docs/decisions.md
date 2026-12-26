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

## Jobs and stock

- **A job's part line has `quantity` too.** The spec has `reservedQty` and `usedQty`; a job
  waiting for parts has nothing reserved, so the planned quantity needs its own field.
  `reservedQty` goes back to 0 when the job is done or cancelled.
- **`history` on the job** (status, time, person), because the job page shows it.
- **Waiting jobs are also retried after Done and Cancel.** The spec names stock-in only, but
  released parts would otherwise lie free while a job waits for them.
- **Sending the diagnosis finishes the diagnosis job.** No separate Done press.
- **A mechanic may report a part that was not planned**; it is added to the job and billed.
- **A planned part the mechanic does not mention counts as used**, so Done can be one press.
