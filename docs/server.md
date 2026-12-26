# The server

## How a request travels

For `POST /api/customers`:

1. `express.json()` reads the body and `cookieParser` reads the cookie (`app.js`).
2. `requireLogin` checks the login token in the cookie and finds the user.
3. `requireRole('MANAGER')` refuses a mechanic with status 403.
4. `validate(customerSchema)` checks the fields with Zod and cleans them.
5. The route handler does the work, using the models or a service.
6. If anything throws, `errorHandler` answers in one format:
   `{ "error": { "code", "message", "fields" } }`.

The checks are on the server, so hiding a button in the page is never the only protection.

## The folders

| Folder | What is in it |
|---|---|
| `src/routes/` | One file per address group: reads the request, sends the answer |
| `src/schemas/` | The Zod rules for each form |
| `src/middleware/` | Sign-in and role check, validation, errors |
| `src/services/` | Work that touches several records ([jobs and stock](jobs-and-stock.md), settings, change messages) |
| `src/models/` | The collections ([database](database.md)) |
| `src/scheduler/` | The scheduling algorithm and the live scheduler that runs it: the working-time clock, the queue, ready times and questions to mechanics ([algorithm](algorithm.md), [live scheduler](live-scheduler.md)) |
| `src/simulator/` | Compares four algorithms on the same made-up weeks ([algorithm](algorithm.md)) |
| `src/seed/` | `npm run seed` |

`src/app.js` builds the app and `src/index.js` starts listening, so tests can use the app
without a network port. `services/changes.js` is the one place that says "something changed"
after a job, stock or mechanic changes; the scheduler listens there.

## Sign-in

The password is compared with its bcrypt hash. The server then signs a token (JWT) with the
user's id and puts it in an `httpOnly` cookie, which page scripts cannot read. It lasts
12 hours. The demo runs over plain http on one computer; a deployment on the internet would
also use https and mark the cookie `secure`.

## Endpoints

A list answers `{ "items": [...] }`; lists of records hide switched-off ones unless
`?includeInactive=true`. `PUT` changes only the fields that are sent. `DELETE` answers
`{ "deactivated": true }` when the record was in use and was only switched off.

| Method and address | Who | Does |
|---|---|---|
| `POST /api/auth/login`, `/logout`, `GET /api/auth/me` | anyone | Sign in, out, who am I |
| `GET`, `POST /api/customers`; `GET`, `PUT`, `DELETE /api/customers/:id` | manager | Customers; `?search=` name, phone or plate; each customer includes its vehicles |
| the same five for `/api/vehicles` | manager | Vehicles; `?search=` registration, `?customer=`. Spaces and dashes do not matter: `BA-78-PA-9043` is the same plate as `BA 78 PA 9043` |
| the same five for `/api/services` | manager | Catalogue; `?vehicleType=` |
| the same five for `/api/mechanics` | manager | Mechanics, their skills and duty |
| `GET /api/parts` | both | Parts; a mechanic gets no prices |
| `POST /api/parts`; `GET`, `PUT`, `DELETE /api/parts/:id` | manager | Parts |
| `POST /api/parts/:id/stock-in` | manager | Add delivered stock |
| `GET /api/parts/:id/movements` | manager | Stock history of a part |
| `GET`, `PUT /api/settings` | manager | Rules and working hours |
| `GET /api/skills` | both | Skills the mechanics have, for forms |
| `POST /api/jobs/preview` | manager | Time, parts and price of a new job, without saving it |
| `POST /api/jobs`, `GET /api/jobs` | manager | Register; list with `?status=`, `?vehicle=`, `?customer=`, `?search=`, `?page=` |
| `GET /api/jobs/:id` | manager, or the job's mechanic | One job with history, its diagnosis or repair |
| `POST /api/jobs/:id/approve`, `/decline`, `/cancel` | manager | The customer's answer; cancel |
| `POST /api/jobs/:id/start`, `/done` | the job's mechanic | Start; finish with the parts used |
| `POST /api/jobs/:id/diagnosis` | the job's mechanic | Result of a diagnosis; creates the repair |
| `POST /api/jobs/:id/resume` | the job's mechanic | Back to the paused job |
| `GET /api/queue` | manager | The day of each mechanic, the waiting jobs in expected order, and the jobs on hold |
| `GET /api/decisions` | manager | The scheduler's last 50 decisions; `?job=` |
| `GET /api/me/work` | mechanic | Own current, paused and next job, and an open question |
| `POST /api/prompts/:id/answer` | the mechanic who was asked | `ACCEPT`, `LATER` or `DECLINE` |
| `POST /api/simulations` | manager | Compares the four algorithms |
| `POST /api/bills` `{ job, discount }` | manager | Make the bill of a finished visit |
| `GET /api/bills`, `GET /api/bills/:id` | manager | Bills (`?status=UNPAID`), one bill for printing |
| `POST /api/bills/:id/pay` | manager | Mark a bill paid |
| `GET /api/dashboard` | manager | Today's figures |

## Bills, dashboard and learning

- **Bill.** A diagnosis and its repair make one visit and get one bill, only when all its jobs
  are done or cancelled. Each done job adds its labour and the parts really used. The lines
  are copied into the bill, so it never changes later. A visit is billed once and paid once.
- **Dashboard.** Jobs done today (Nepal date); average working minutes from arrival to start
  of the jobs started today; jobs waiting in the queue; unpaid bills; the last 10 finished jobs
  with the ready time promised and the time done; parts at or below the reorder level.
- **Learning.** When a job with exactly one service is done, the catalogue estimate moves
  towards the time it took: `0.3 × actual + 0.7 × old`, with `actual` kept between half and
  twice the old value. Example: estimate 40, actual 50, new estimate 43.

## Related files

- `server/src/app.js`, `server/src/routes/`, `server/src/middleware/`
- `server/src/services/billing.js`, `dashboard.js`, `learning.js`
- `server/tests/records.test.js`, `access.test.js`, `billing.test.js`
