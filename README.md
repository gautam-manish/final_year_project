# GarageFlow

GarageFlow runs one garage's jobs, parts and bills. Its scheduler decides which job is
next, who does it, and whether a long repair should pause for a quick one. It also
estimates when each vehicle will be ready.

It is a final-year BCA project built with MongoDB, Express, React and Node.js.

- [Project specification](docs/spec.md)

The project is being built module by module.

## Setup

Needs Node.js 20.6 or newer and Docker (for MongoDB).

```bash
docker compose up -d
```

```bash
npm run setup
```

```bash
npm run seed
```

```bash
npm run dev
```

The demo data holds a week of finished jobs and bills, and a garage in the middle of a day.
`npm test` runs the tests. `npm run seed -- --reset` deletes the data and loads the demo again.

`npm run demo -- --reset` deletes the data and makes a busy day, to show live how a long repair
pauses for a quick job. It prints the steps ([how it works](docs/live-scheduler.md)).

| Demo sign-in | Email | Password |
|---|---|---|
| Manager | manager@garageflow.test | manager-demo-2026 |
| Mechanic (general, engine) | ramesh@garageflow.test | mechanic-demo-2026 |
| Mechanic (general, electrical) | sita@garageflow.test | mechanic-demo-2026 |
