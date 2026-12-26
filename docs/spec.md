# GarageFlow: Project Specification

This is the full brief for the agent building GarageFlow. Read all of it before writing code.

## 1. How to work

- Build **one phase at a time** (section 13). At the end of each phase, run the tests, list what was built, say how to try it, then **stop and wait for approval**.
- The owner is a final-year BCA student who must explain every part in a viva. Prefer plain, readable code over clever code. Explain the reasoning in short comments, especially in the scheduler.
- **Do not use any scheduling, queueing or optimisation library.** The scheduler must be written from scratch.
- Do not add features outside this spec. Put suggestions in `docs/ideas.md`.
- If something is unclear and affects the data model or the scheduler, ask. Otherwise choose the simplest option and record it in `docs/decisions.md`.
- Never invent or adjust simulation results. Report what the code produces, even if HRRN does badly on a measure.

## 2. The project

**Problem.** In a small garage, customers with a 10-minute job, such as a puncture, may wait hours behind a long repair. Always doing short jobs first is no answer, because long repairs then keep being postponed. Garages also struggle to say when a vehicle will be ready, and may find out too late that a part is missing.

**Solution.** GarageFlow manages one garage's jobs, parts and bills. Its scheduler decides which job is next, who does it, and whether a long job should pause briefly for a quick one. It also estimates when each vehicle will be ready.

**Context.** Solo final-year project, about one semester. One garage, two mechanics in the demo. Mechanics are database records, so three or four must work without code changes.

### In scope
Login for two roles, customers, vehicles, service catalogue, parts stock, job cards, diagnosis, scheduling, controlled interruption, ready-time estimates, billing, a small dashboard, and a simulator comparing four algorithms.

### Out of scope
Multiple branches, customer accounts, mobile apps, online payment, suppliers, payroll, AI diagnosis, SMS or email, splitting repairs into steps.

## 3. Technology

| Part | Choice |
|---|---|
| Frontend | React with Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Language | JavaScript (ES modules), not TypeScript |
| Login | JWT in an httpOnly cookie, bcrypt password hashes |
| Validation | Zod on every write endpoint |
| Tests | Vitest, plus Supertest for the API |
| Live updates | Poll every 10 seconds; no WebSockets |

Stock reservation uses MongoDB transactions, which **need a replica set**. Use MongoDB Atlas or a local single-node replica set, and document the setup in the README.

```
garageflow/
  client/src/{pages,components,api}
  server/src/
    models/  routes/  middleware/
    services/            # stock, jobs, billing
    scheduler/
      scheduler.js       # pure logic: no database, no Date.now()
      clock.js           # real dates <-> working minutes
      schedulerService.js# loads data, calls scheduler.js, saves the result
    simulator/
  server/tests/
  docs/
```

## 4. Roles

**Manager (also the receptionist)**: registers customers, vehicles and jobs; records customer approval; manages catalogue, stock, mechanics and settings; makes bills; sees the queue, dashboard and simulator.

**Mechanic**: sees only their current job, any paused job, their likely next job and any interruption prompt. Can press Start, Done and Resume, answer prompts, record parts used, and submit a diagnosis. Cannot see other mechanics' jobs or the garage's finances.

Enforce roles on the server, not only by hiding buttons.

## 5. Data model

All collections have `createdAt` and `updatedAt`. Money is a whole number of paisa, displayed as NPR.

**User**: name, email (unique), passwordHash, role (`MANAGER` | `MECHANIC`), skills [String], onDuty Boolean, active Boolean

**Customer**: name, phone, address (optional)

**Vehicle**: customer, type (`BIKE` | `CAR`), registrationNo (unique), make, model

**Service** (catalogue): name, vehicleType, estimateMinutes, requiredSkills [String], parts [{ part, quantity }], labourPrice, active

**Part**: name, unit, onHand, reserved, reorderLevel, price. Available = `onHand - reserved`.

**StockMovement**: part, change, type (`STOCK_IN` | `RESERVE` | `RELEASE` | `CONSUME` | `ADJUST`), job (optional), user

**Job**:
- jobNumber (`GF-0001`; a repair created from a diagnosis is `GF-0001-R`)
- type: `SERVICE` | `DIAGNOSIS` | `REPAIR`; parentJob (repairs only)
- customer, vehicle, services [], reportedProblem, diagnosisNotes
- estimateMinutes (copied when created, so later catalogue changes do not alter it), requiredSkills []
- parts [{ part, reservedQty, usedQty, unitPrice }], labourPrice
- status, mechanic
- arrivedAt, deadline (optional, set only when the customer has a real deadline)
- quotedReadyFrom, quotedReadyTo
- startedAt, lastResumedAt, pausedAt, finishedAt, workedMinutes, pausedMinutes

**Prompt**: quickJob, longJob, mechanic, status (`PENDING` | `DEFERRED` | `ACCEPTED` | `DECLINED` | `EXPIRED` | `CANCELLED`), askAgainAt, answeredAt

**Decision** (the scheduler's log): at, kind (`ASSIGN` | `INTERRUPT`), mechanic, chosenJob, reason, candidates [{ job, waited, estimate, score }]. This lets the owner show *why* a job was chosen.

**Bill**: billNumber, rootJob, customer, lines [{ label, quantity, unitPrice, amount }], discount, total, status (`UNPAID` | `PAID`), paidAt

**Settings** (one document): section 7.

## 6. Job flow

### Registration
1. The manager finds or creates the customer and vehicle.
2. They choose one or more catalogue services, **or** "Needs diagnosis" with a description of the problem.
3. For services, the estimate, skills, parts and labour price are the combined values of the services chosen.
4. A diagnosis is a job with a fixed 30-minute estimate and no parts.
5. If no active mechanic has all the required skills, refuse the job with a clear message.
6. Show the estimated ready range before saving.

### After a diagnosis
The mechanic enters the finding, repair time, parts, required skills and labour price, **or** chooses "No repair needed".

A repair becomes a new `REPAIR` job in `WAITING_APPROVAL`. It **keeps the diagnosis job's `arrivedAt`**, so the customer does not lose their place. If the customer declines, the repair is cancelled and only the diagnosis is billed.

### Statuses

| From | To | When |
|---|---|---|
| (new) | READY | No approval needed, and all parts reserved |
| (new) | WAITING_PARTS | Parts are short |
| (new) | WAITING_APPROVAL | Repair created from a diagnosis |
| WAITING_APPROVAL | READY or WAITING_PARTS | Customer approves |
| WAITING_PARTS | READY | Stock arrives and is reserved |
| READY | ASSIGNED | Scheduler gives it to a free mechanic |
| READY | IN_PROGRESS | Quick job accepted through a prompt |
| ASSIGNED | IN_PROGRESS | Mechanic presses Start |
| IN_PROGRESS | PAUSED | Mechanic accepts a prompt |
| PAUSED | IN_PROGRESS | Mechanic presses Resume |
| IN_PROGRESS | DONE | Mechanic presses Done |
| Any status before IN_PROGRESS | CANCELLED | Manager cancels |

Keep these transitions in one place and reject all others with HTTP 409.

### Stock rules
- Reserve **all** of a job's parts or none, in one transaction. The update must check that enough is available, so two jobs can never reserve the same item.
- On Done, the mechanic confirms the quantities used. Consume those and release the rest. Using more than was reserved requires enough available stock.
- On Cancel, release everything reserved.
- When stock comes in, retry `WAITING_PARTS` jobs, oldest `arrivedAt` first.

## 7. Settings

These are starting values, to be checked with a real garage. The scheduler receives them as an argument and never hardcodes them.

| Setting | Default | Meaning |
|---|---|---|
| quickJobMax | 20 min | Jobs this long or shorter count as quick |
| longJobMin | 60 min | Only jobs this long or longer can be interrupted |
| interruptionBudgetPct | 0.20 | Share of a long job's estimate it can be paused for |
| minWorkGap | 30 min | Work needed after starting or resuming before an interruption |
| freeSoon | 15 min | Do not interrupt if a suitable mechanic will be free by then |
| changeover | 5 min | Time lost stopping and restarting |
| quoteBuffer | 15 min | Added to the top of the ready range |
| overrunFloor | 5 min | Remaining time assumed for a job past its estimate |
| learningRate | 0.3 | Weight given to the newest actual time |
| diagnosisMinutes | 30 min | Length of a diagnosis |
| promptExpiry | 5 min | An unanswered prompt expires |
| declineCooldown | 15 min | Wait before prompting a mechanic who declined |
| openTime, closeTime | 09:00, 18:00 | Working hours, Asia/Kathmandu |
| closedDays | Saturday | |

## 8. The algorithm

GarageFlow uses **HRRN (Highest Response Ratio Next)**, a known CPU scheduling algorithm by Per Brinch Hansen, adapted for several mechanics, skills and parts, with controlled interruption added. Never describe it as a newly invented algorithm.

All times inside `scheduler.js` are **whole working minutes**. `clock.js` converts real dates and skips closed hours, so a night never counts as waiting or working time.

### 8.1 Choose the next job: HRRN

```
score = (waited + estimate) / estimate        waited = now - arrivedAt
```

`pickNextJob(mechanic, queue, now, settings)`:
1. Keep `READY` jobs whose required skills the mechanic has.
2. If any of them has a customer `deadline` and has reached its latest start time, choose the one with the earliest latest start time.
   `latestStart = deadline - estimate - interruptionBudget`
3. Otherwise choose the highest score.
4. Break ties by earlier `arrivedAt`, then by jobNumber.

> **Important:** step 2 applies only to a `deadline` the customer actually gave. Do **not** apply it to the system's own quoted times. In a trial simulation, doing so roughly doubled quick jobs' average wait and removed most of HRRN's benefit.

### 8.2 Choose the mechanic
Jobs stay in one shared queue and are **not** assigned at registration. When an on-duty mechanic has no assigned, running or paused job, call `pickNextJob` for them. If several are free, handle them in a fixed order. This is list scheduling: work goes to the first suitable free mechanic.

### 8.3 Controlled interruption
HRRN never interrupts a running job. This rule is added on top.

```
budgetTotal = estimate * interruptionBudgetPct      (long jobs only, otherwise 0)
budgetLeft  = budgetTotal - pausedMinutes
```

`findInterruption(queue, mechanics, now, settings)` looks at quick `READY` jobs, highest score first. For each one:
1. Find on-duty mechanics with the right skills.
2. If any will be free within `freeSoon`, do not interrupt for this job. A mechanic's time until free includes any paused job they must return to.
3. Otherwise keep mechanics where **all** of these are true:
   - their current job is `IN_PROGRESS` with an estimate of at least `longJobMin`
   - they have no paused job already
   - they have worked at least `minWorkGap` since starting or last resuming
   - `budgetLeft >= quickJob.estimate + changeover`
   - they have no open prompt and are not in the decline cooldown
4. Prompt the one with the most budget left. If nobody qualifies, the quick job stays in the queue.

**The mechanic's answers**
- **Pause now**: check the rules again, then pause the long job and start the quick one.
- **Need 5 minutes**: hold the prompt and ask once more after 5 minutes, this time without this option.
- **Not safe to stop**: decline, start the cooldown and check for another mechanic.
- No answer: the prompt expires and is treated as a decline.

If a suitable mechanic becomes free while a prompt is open, assign the quick job normally and cancel the prompt.

**Return rule.** After the quick job, the mechanic must resume the paused job. It never goes back to the queue, and nothing else can be assigned to them first. Only one job per mechanic can be paused. `pausedMinutes` counts everything from Pause to Resume.

The budget limits interruptions but is not a perfect guarantee: a quick job that overruns can push a pause slightly over it. The job then cannot be interrupted again.

### 8.4 Estimate ready times
`forecast(queue, mechanics, now, settings)` plays the queue forward without changing real data:

```
freeAt[m] = now + time until m is free
while jobs and mechanics remain:
    m = mechanic with the smallest freeAt
    j = pickNextJob(m, remaining jobs, freeAt[m])
    if none: remove m from the list; continue
    ready[j] = freeAt[m] + j.estimate
    freeAt[m] = ready[j]
```

Remaining time for a running job is `max(estimate - worked, overrunFloor)`.

Show customers a range: **from** the forecast **to** forecast + interruption budget + `quoteBuffer`. Label it "about". Store the first quote, so quoted and actual times can be compared. Recalculate the live forecast after every change.

### 8.5 Learn better estimates

```
newEstimate = learningRate * actual + (1 - learningRate) * oldEstimate
```

Update a catalogue service only when a `SERVICE` job with exactly one service is done, because time cannot be divided fairly between several. `actual` is worked time without pauses, limited to between 0.5 and 2 times the old estimate so one odd job cannot distort it.

### 8.6 When the scheduler runs
Run it after: a job becomes READY, Done, Resume, a prompt answer, a cancellation, a mechanic's duty change, and a stock-in. Also run it every 60 seconds, because the work gap and "free soon" change with time.

Each run first assigns free mechanics, then checks for interruptions. Runs must not overlap: use a simple in-process lock, and make each assignment conditional on the job still being `READY`. A mechanic cannot go off duty while they have an active job.

## 9. API

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Records | CRUD for `/api/customers`, `/api/vehicles`, `/api/services`, `/api/parts`, `/api/mechanics` |
| Stock | `POST /api/parts/:id/stock-in`, `GET /api/parts/:id/movements` |
| Jobs | `POST /api/jobs/preview`, `POST /api/jobs`, `GET /api/jobs`, `GET /api/jobs/:id` |
| Manager actions | `POST /api/jobs/:id/approve`, `/decline`, `/cancel` |
| Mechanic actions | `POST /api/jobs/:id/start`, `/done`, `/resume`, `/diagnosis` |
| Mechanic view | `GET /api/me/work`, `POST /api/prompts/:id/answer` |
| Queue | `GET /api/queue`, `GET /api/decisions` |
| Bills | `POST /api/bills`, `GET /api/bills/:id`, `POST /api/bills/:id/pay` |
| Other | `GET /api/dashboard`, `GET /api/settings`, `PUT /api/settings`, `POST /api/simulations` |

Errors use one format: `{ "error": { "code", "message", "fields" } }`. Deactivate records that are in use instead of deleting them.

## 10. Screens

Clean and simple: a light theme, one accent colour, readable text, clear status labels that do not depend on colour alone. Every list needs loading, empty and error states.

**Manager**
1. **Queue** (home): what each mechanic is doing now, then waiting jobs in expected order with score, wait and ready time. "Why this order?" opens the decision log.
2. **New job**: customer, vehicle, service or diagnosis, then the ready range before saving.
3. **Job details**: status history, parts, times, approval buttons.
4. **Parts**: stock, reserved, low-stock warning, stock-in.
5. **Catalogue**, **Customers and vehicles**, **Mechanics**, **Settings**.
6. **Bill**: printable, labour plus parts. A diagnosis and its repair share one bill, made only when all linked jobs are done or cancelled.
7. **Dashboard**: jobs done today, average wait, quoted versus actual ready time, low stock.
8. **Algorithm comparison**: section 11.

**Mechanic** (must work well on a phone)
1. **My work**: the current job with large Start and Done buttons, any paused job with Resume, and the likely next job.
2. **Interruption prompt**: names the quick job, its time and the budget left, with the three answers from 8.3.
3. **Diagnosis form.**

## 11. Simulator

This produces the results chapter of the report. It must call the **same functions in `scheduler.js`** as the live system.

**Compare:** FCFS, Shortest Job First, HRRN, and HRRN with interruptions.

**Workload:** jobs arrive at random over five working days (2,700 minutes) for two mechanics. Default mix: 45% quick (10-20 min), 35% medium (30-50 min), 20% long (120-240 min). Actual time is the estimate times a random factor between 0.8 and 1.3. The arrival rate is set to keep mechanics about 70%, 85% or 95% busy.

**Fairness of the test:** use a seeded random generator, and give all four algorithms exactly the same jobs. Run at least 50 seeds per setting. Add the changeover time whenever a job is interrupted.

**Measure:** average wait, average wait for quick jobs, average wait and turnaround for long jobs, longest wait, error between forecast and actual finish, and mechanic utilisation.

**Page:** choose the load and number of runs, then see a results table, bar charts and a CSV download.

Trial results at about 85% busy (60 seeds, averages in minutes), as a rough check only:

| | FCFS | SJF | HRRN | HRRN + interruptions |
|---|---|---|---|---|
| Average wait, all jobs | 115 | 59 | 71 | 63 |
| Average wait, quick jobs | 114 | 30 | 43 | 19 |
| Turnaround, long jobs | 301 | 333 | 333 | 358 |
| Longest wait in a run | 336 | 611 | 383 | 397 |

Do not copy these numbers into the report. The project's own simulator must produce its own. If its pattern is very different, look for a bug in either version instead of adjusting the results.

## 12. Tests that must pass

Times are clock times on one working day. Both mechanics have every skill.

1. **Score.** At 10:45, a 180-min job that arrived at 10:00 scores 1.25. A 45-min job that arrived at 10:35 scores 1.22. The 180-min job is chosen.
2. **No starvation.** After a 180-min job has waited 180 minutes (2.0), it beats a 15-min job that has waited 10 (1.67).
3. **Deadline.** A 45-min job that has waited 10 min, with a deadline 40 min away, is chosen over a 15-min job that has waited 15 min (score 2.0). Without the deadline, the 15-min job is chosen.
4. **Shared queue.** At 10:00, M1 starts a 30-min diagnosis (Car A) and M2 a 45-min job. A 15-min job B arrives at 10:05 and a 20-min job C at 10:10. At 10:30, A's 180-min repair is approved. Expected: M1 does B 10:30-10:45, then C 10:45-11:05; M2 does A's repair 10:45-13:45.
5. **Interruptions** (changeover set to 0). At 10:00, M1 starts a 180-min job (budget 36) and M2 a 120-min job (budget 24).
   - 10:40: a 20-min job arrives. M1 is prompted, answers "Need 5 minutes", pauses 10:45-11:05.
   - 11:20: a 15-min job arrives. M1 resumed only 15 min ago, so M2 is prompted and pauses 11:20-11:35.
   - 11:50: a 20-min job arrives. Budgets left are 16 and 9, so nobody is prompted.
   - M2 finishes at 12:15 and does the waiting job until 12:35. M1 finishes at 13:20.
6. **Free soon.** If a suitable mechanic will be free in 15 minutes or less, nobody is prompted.
7. **Return rule.** A mechanic with a paused job is never assigned anything else.
8. **Skills.** A mechanic is never given a job needing a skill they lack.
9. **Learning.** Estimate 40, actual 50, gives 43.
10. **Clock.** With closing at 18:00, a 180-min job started at 16:00 on Sunday is ready at 10:00 on Monday. Saturday is skipped.
11. **Stock.** Two simultaneous requests for the last item: one is reserved, the other becomes `WAITING_PARTS`. Stock never goes below zero.
12. **Access.** A mechanic cannot call manager endpoints or act on another mechanic's job.

## 13. Phases

| Phase | Build | Done when |
|---|---|---|
| 1 | Project setup, `scheduler.js` and `clock.js` | Tests 1-10 pass with no database |
| 2 | Database, login, roles, customers, vehicles, catalogue, parts, mechanics, seed data | Both roles can log in; test 12 passes for the endpoints built so far |
| 3 | Job registration, statuses, diagnosis, approval, stock reservation | A job can move from registration to done by API; test 11 passes |
| 4 | Scheduler connected, queue screen, mechanic screen, ready times, decision log | Two mechanics can work through a mixed queue |
| 5 | Interruption prompts, pause and resume | Test 5 works in the running app |
| 6 | Simulator and comparison page | All four algorithms run on identical workloads |
| 7 | Billing, dashboard, settings, learning | A full visit can be billed and marked paid |
| 8 | Polish, full test run, README, demo data | A new person can set it up from the README |

Aim to finish phases 1-6 before the midterm (week 12 of the semester), because it carries most of the marks.

## 14. Seed data

One manager and two mechanics, with passwords read from `.env`. One mechanic has `general` and `engine` skills, the other `general` and `electrical`. Diagnoses need `general`. All times and prices are placeholders to check with a local garage.

| Service | Vehicle | Minutes | Skill | Parts |
|---|---|---|---|---|
| Puncture repair | Bike | 15 | general | Patch x1 |
| Oil change | Bike | 15 | general | Engine oil 1 L |
| Brake pads | Bike | 45 | general | Brake pad set x1 |
| Full servicing | Bike | 120 | general | Engine oil 1 L, air filter x1 |
| Oil change | Car | 40 | general | Engine oil 4 L, oil filter x1 |
| Battery replacement | Car | 20 | electrical | Battery x1 |
| Clutch repair | Car | 180 | engine | Clutch plate x1 |

Also add a demo command that creates a busy day, including a long job in progress and a quick job about to arrive, so the interruption can be shown live in the viva.

## 15. Documents to keep updated

- `README.md`: setup, running, tests, demo logins
- `docs/algorithm.md`: the scheduler in plain words, with one example worked by hand
- `docs/decisions.md`: choices made and why
- `docs/diagrams.md`: use case, ER, job status and scheduler flow diagrams in Mermaid, for the report
