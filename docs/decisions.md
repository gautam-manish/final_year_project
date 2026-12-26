# Decisions

Where the project differs from [the specification](spec.md), or fills a gap in it.

## Setup

- **`bcryptjs` instead of `bcrypt`.** It does the same work in plain JavaScript, so it installs
  on any computer without a compiler.
- **The database container uses port 27018.** The usual port 27017 may already be taken by
  another MongoDB on the same computer.
- **Node.js 22.22 or newer.** The spec names no version. React Router 8 needs this one, and the
  other packages accept it too.

## Server and data

- **`active` on customers, vehicles and parts.** The spec gives it only to users and services,
  but asks that records in use are switched off instead of deleted. These need it too.
- **`diagnosisPrice` setting.** The spec bills a diagnosis but gives it no price. It is now a
  setting (NPR 300), copied to each diagnosis job.
- **No `ADJUST` stock movement.** The spec lists it but has no screen or address that makes
  one, so there is no code for it. A stock correction screen is in [ideas](ideas.md).
- **Stock is counted in whole units** (pieces, litres, sets).
- **`GET /api/skills` added**, so the service and diagnosis forms can offer the skills.
- **A quick job must be shorter than a long one.** The server refuses other settings, because
  a job could then be quick and long at once.
- **`PUT` changes only the fields sent**, so a single switch such as "on duty" is one small request.
- **One set of demo passwords in `server/.env`**: one for the manager, one for both mechanics.

## Jobs and stock

- **A job's part line has `quantity` too.** The spec has `reservedQty` and `usedQty`; a job
  waiting for parts has nothing reserved, so the planned quantity needs its own field.
  `reservedQty` goes back to 0 when the job is done or cancelled.
- **A part cannot be removed while a job that is not finished needs it.** The spec only says that
  records in use are switched off. Switching off this one would hide a part that is still needed.
- **`history` on the job** (status, time, person), because the job page shows it.
- **Waiting jobs are also retried after Done and Cancel.** The spec names stock-in only, but
  released parts would otherwise lie free while a job waits for them.
- **Sending the diagnosis finishes the diagnosis job.** No separate Done press.
- **A mechanic may report a part that was not planned**; it is added to the job and billed.
- **A planned part the mechanic does not mention counts as used**, so Done can be one press.
- **A mechanic's view of a job has no prices**, as mechanics do not see the garage's finances.
- **The job list is searchable by number or plate and comes 20 to a page**, with a `total`.

## Algorithm

- **Working minutes are counted from 1 January 1970.** The scheduler only needs differences, so
  any fixed start is fine, and this one needs no setting.
- **Nepal's time is a fixed offset of 5 hours 45 minutes.** Nepal has no summer time, so a time
  library is not needed.
- **An open question counts as "already asked".** The spec does not say what happens to a quick
  job while a mechanic is thinking. We do not ask a second mechanic about the same job.
- **The interruption budget is rounded to a whole minute,** because all times are whole minutes.
- **Mechanics who are free at the same time get work in a fixed order.** The spec asks for this. It
  is easy to explain and to test.
- **A job far past its estimate no longer counts as "free soon".** In the spec a job past its
  estimate always has 5 minutes left (`overrunFloor`). So a job that was an hour late blocked every
  interruption, and a quick job waited behind it although another mechanic could have paused. Now,
  only for the interruption check, a job is believed until it is more than `freeSoon` (15 minutes)
  past its estimate. This includes a paused job behind the current one. The forecast is unchanged.
  The simulator's results of "HRRN with interruptions" before and after (50 weeks, 85% busy, in
  minutes; the other three algorithms do not change):

  | | Before | After |
  |---|---|---|
  | Average wait, all jobs | 59.1 | 59.4 |
  | Average wait, quick jobs | 17.4 | 17.4 |
  | Average wait, long jobs | 143.4 | 143.9 |
  | Turnaround, long jobs | 350.2 | 351.7 |
  | Longest wait in a run | 419.0 | 419.1 |
  | Forecast error | 34.0 | 34.4 |

  These averages got slightly worse, not better. We keep the rule because it repairs a single bad
  case: a quick job no longer waits for hours for a mechanic who only seems to be nearly free.

## Live scheduler

- **Every run also sets the first quote.** A job can become ready by registration, approval or a
  delivery. Setting the quote in the run covers all three in one place.
- **A question expires after 5 real minutes, and at closing time it is withdrawn.** It is about a
  person looking at a phone, so the normal clock fits better than working minutes. Nobody is asked
  while the garage is closed.
- **"Need 5 minutes" is fixed, not a setting.** The text of the button says 5 minutes.
- **If the rules no longer hold when the mechanic says yes, the question is withdrawn** and the
  mechanic is told to carry on. The spec asks for the second check but not for what follows.
- **The lock is a chain of promises in the server's memory.** The spec asks for a simple in-process
  lock. It means the server must run as one process, which is enough for one garage.
- **The demo moves the opening hours to the time it is run.** Working minutes stand still while the
  garage is closed, so in the evening nothing would happen. The demo says how to change it back.

## Simulator

- **The changeover is counted before the quick job starts.** The spec does not say where the 5
  minutes go. Counting them first makes the quick job's customer wait for them, so our own
  algorithm gets no advantage.
- **Every simulated mechanic can do every job, and agrees to pause.** The simulator tests the
  order of work. Skills and refusals would add more things that could explain a difference.
- **Utilisation counts only work during the five days.** The minutes after the last arrival,
  when the garage empties, would make the number depend on one last long job.
- **The random generator is written by hand (Park-Miller).** JavaScript's own generator cannot
  start from a seed.

## Bills, dashboard and learning

- **`GET /api/bills` added**, so the manager can find unpaid bills.
- **The discount is an amount, given when the bill is made**, and cannot exceed the bill.
- **A job finished in no working time teaches nothing** (done outside opening hours); else
  one evening job would halve a catalogue estimate.
- **Average wait leaves repair jobs out.** A repair keeps the arrival time of its diagnosis,
  so it would also count the diagnosis and the wait for the customer's answer.
- **The dashboard's average wait is today's**, and it also shows the queue length and unpaid
  bills. The spec names no period and does not list these two.

## Client

- **"Remove" instead of "Delete".** The server deletes a record nobody uses and only switches off
  the others. The button promises what is always true: it leaves the list.
- **Office lists drop columns on a phone.** The spec asks only the mechanic's pages to work there,
  but a manager sometimes looks something up on a phone.
- **Pages for all jobs and all bills.** The spec has no screen to find a finished job again, or to
  see who still has to pay.
- **"Why this order?" is a page of its own.** The decision log needs room for the jobs that were
  compared, and a page has an address that can be opened directly.
- **The score on the queue page is the one of this minute, the order is the expected one.** A short
  job may stand above one with a higher score, because it will have gained more when a mechanic is
  free. A line under the table says so.
- **The question to pause takes the whole page of the mechanic.** A customer waits for the answer,
  and big buttons cannot be missed or hit by mistake.
- **"Utilisation" has no bar chart.** It is the same for all four algorithms, so bars would show nothing.

## Related files

- [Project specification](spec.md), [ideas not built](ideas.md)
