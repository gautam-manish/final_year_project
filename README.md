# GarageFlow

GarageFlow runs one garage's jobs, parts and bills. Its scheduler decides which job is next, who
does it, and whether a long repair should pause for a quick one. It also tells the customer about
when the vehicle will be ready.

It is a final-year BCA project built with MongoDB, Express, React and Node.js, in plain
JavaScript. The scheduling algorithm is written by hand.

![The queue: each mechanic's day, the waiting jobs and the job on hold](docs/images/queue.png)

*The manager's queue. Ramesh has paused a long repair for a puncture (the amber band).*

<img src="docs/images/mechanic-question.png" width="300" alt="A mechanic is asked to pause for a quick job">

*On the mechanic's phone: Pause now, Need 5 minutes, or Not safe to stop.*

![Results of four algorithms on the same simulated weeks](docs/images/comparison.png)

*The simulator compares four algorithms on the same jobs.*

## How it decides

- **Highest Response Ratio Next (HRRN)**, by Per Brinch Hansen:
  `score = (waited + estimate) / estimate`. Short jobs go early, and long jobs still get their turn.
- **A controlled interruption**, our own rule on top: a long job may pause briefly for a quick one,
  only if the mechanic agrees.
- A job with a real customer deadline goes first when it must start now.

[The algorithm in plain words](docs/algorithm.md), with an example worked by hand.

## Quick start

You need Node.js 22.22 or newer and Docker. New to these? Follow the
[walkthrough](docs/walkthrough.md), which starts on a fresh computer.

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

Open <http://localhost:5173>.

`npm run seed` keeps the garage's real opening hours, so outside them (or on Saturday) waiting times
stand still. To try things at any hour, use `npm run demo -- --reset` (it deletes the data first).

| Demo sign-in | Email | Password |
|---|---|---|
| Manager | manager@garageflow.test | manager-demo-2026 |
| Mechanic (general, engine) | ramesh@garageflow.test | mechanic-demo-2026 |
| Mechanic (general, electrical) | sita@garageflow.test | mechanic-demo-2026 |

`npm run demo -- --reset` deletes the data and makes a busy day, to show the interruption live.
`npm run seed -- --reset` brings the normal demo data back.

## Tests

The database must be running. The tests use their own database.

```bash
npm test
```

## Folders

| Folder | What is in it |
|---|---|
| `server/src/scheduler/` | The algorithm (`scheduler.js`), the clock and the live scheduler |
| `server/src/simulator/` | The comparison of the four algorithms |
| `server/src/routes/`, `services/`, `models/` | The API, the garage's rules, the database collections |
| `server/src/seed/` | Demo data |
| `server/tests/` | Tests |
| `client/src/` | The React pages |
| `scripts/` | `npm run setup` and `npm run dev` |
| `docs/` | Documentation |

## Documentation

[Index and reading order](docs/README.md)

- [Walkthrough](docs/walkthrough.md): set up and use the system
- [The scheduling algorithm](docs/algorithm.md)
- [Diagrams](docs/diagrams.md)
- [Viva questions](docs/viva.md)
- [Jobs and stock](docs/jobs-and-stock.md)
- [The live scheduler](docs/live-scheduler.md)
- [The server](docs/server.md), [the database](docs/database.md), [the client](docs/client.md)
- [Decisions](docs/decisions.md) and [ideas not built](docs/ideas.md)
- [Project specification](docs/spec.md)

## Related files

- `package.json`: the commands
- `docker-compose.yml`: the database
- `server/.env.example`: the settings and demo passwords
