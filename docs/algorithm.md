# The scheduling algorithm

This page explains how GarageFlow decides which job is next, who does it, whether a long
repair should pause for a quick one, and when a vehicle will be ready.

## HRRN, and who made it

**HRRN** means Highest Response Ratio Next. It is a CPU scheduling algorithm by Per Brinch
Hansen, a computer scientist known for his work on operating systems. We did not invent it. We
adapted it to a garage and added one rule on top.

Every waiting job gets a score, and the highest score goes next:

```
score = (waited + estimate) / estimate
```

- A job that has just arrived scores 1.
- The score grows while the job waits. A short job's score grows fast: a 15-minute job reaches
  2 after 15 minutes, a 180-minute job after 180 minutes.
- Every score keeps growing, so every job is chosen in the end.

## Which algorithms we use

Every algorithm here is a published one. We wrote each of them by hand; there is no scheduling
or statistics library in the project.

| Algorithm | Who published it | What it does here | Where we wrote it |
|---|---|---|---|
| Highest Response Ratio Next | Per Brinch Hansen, "An Analysis of Response Ratio Scheduling", IFIP Congress 71, 1971, pages 479-484 | Chooses the next job | `scheduler.js`: `scoreOf`, `rankJobs`, `pickNextJob` |
| List scheduling | R. L. Graham, "Bounds for Certain Multiprocessing Anomalies", Bell System Technical Journal 45, 1966 | Several mechanics share one list; whoever is free takes the next job | `scheduler.js`: `assignFreeMechanics`, `forecast` |
| Exponential smoothing | Robert G. Brown, *Statistical Forecasting for Inventory Control*, 1959 | Learns better estimates from real times | `scheduler.js`: `learnEstimate` |
| First Come First Served | A very old rule; we found no single author. Brinch Hansen's course outline of 1971 lists it together with HRRN | Only in the simulator, for comparison | `algorithms.js`: `pickFirstArrival` |
| Shortest Job First | Usually credited to W. E. Smith, "Various Optimizers for Single-Stage Production", Naval Research Logistics Quarterly 3, 1956 | Only in the simulator, for comparison | `algorithms.js`: `pickShortest` |
| Park-Miller random numbers | S. K. Park and K. W. Miller, "Random Number Generators: Good Ones Are Hard to Find", Communications of the ACM 31, 1988. We use the multiplier 48271, which they recommended later | Gives every algorithm the same jobs | `random.js`: `createRandom` |
| Random arrivals (exponential gaps, inverse transform method) | A textbook method: M. Harchol-Balter, *Introduction to Probability for Computing*, 2024, chapter 13 | Decides when simulated customers arrive | `workload.js`: `randomGap` |

**Our own rule, not a published algorithm: the controlled interruption.** HRRN never stops a
running job. Letting a long job pause for a quick one, with a budget, a minimum work time and
the "free soon" check, is a rule we added on top (`findInterruption`, `canPauseFor`). The
customer's deadline going first is also our addition.

## Why it fits a garage

| Rule | What goes wrong in a garage |
|---|---|
| First Come First Served | A 10-minute puncture waits hours behind a clutch repair. |
| Shortest Job First | A clutch repair is postponed each time a small job arrives. |
| HRRN | Small jobs go early, and a long repair's turn still comes. |

HRRN needs to know how long a job takes. A CPU can only guess that. A garage has a catalogue
with a usual time for each service, so the information is already there.

## What we changed

| HRRN on a CPU | GarageFlow |
|---|---|
| One processor | Several mechanics share one queue |
| Any process can run | A mechanic only gets jobs they have the skills for |
| A process is ready or not | A job is ready only when its parts are reserved |
| No deadlines | A job with a real customer deadline goes first when it must start now |
| Never interrupts | A long job may pause briefly for a quick one, within a budget |
| Time never stops | Only the garage's opening hours count |

The deadline rule uses only a deadline the customer gave. Our own estimated ready times are never
treated as deadlines, because then almost every job becomes urgent and HRRN no longer decides.

## The clock

The scheduler does not use dates. It counts **working minutes**: minutes when the garage is
open. The count stands still at night and on closed days. A job that arrives at 17:50 and is
started at 09:10 the next morning has waited 20 minutes.

`clock.js` turns dates into working minutes and back. Closing time and the next opening time are
the same working minute. So there are two functions for the way back: `toStartDate` gives the
morning, `toEndDate` gives the evening before.

## The functions of `scheduler.js`

The functions are pure. They get the jobs, the mechanics, the time and the settings, and return
an answer. They never read the database or change anything. That is why the live system and the
simulator can use the same code.

| Function | In plain words |
|---|---|
| `scoreOf` | The HRRN score of a job. |
| `interruptionBudget` | How long a job may be paused in total: 20% of its estimate for long jobs, 0 for others. |
| `latestStart` | The last moment a job can start and still meet the customer's deadline. |
| `rankJobs` | All jobs this mechanic can do, best first. Jobs that must start now for a deadline come before the others. A tie goes to the earlier arrival, then the lower job number. |
| `pickNextJob` | The first job of that list. |
| `assignFreeMechanics` | Goes through the mechanics in a fixed order and gives each free one their next job. A mechanic with a paused job is not free. |
| `findInterruption` | Finds a quick job worth pausing a long job for, and the mechanic to ask. |
| `isSomeoneFreeSoon` | Is a suitable mechanic free within 15 minutes? Then nobody has to pause. A job more than 15 minutes past its estimate is no longer believed. |
| `canPauseFor` | May this mechanic's current job pause for this quick job? |
| `budgetLeft` | The pause minutes a long job still has. |
| `workedSoFar` | The work done on a job, without its pauses. |
| `remainingMinutes` | The work a job still needs. A job past its estimate counts as 5 more minutes. |
| `timeUntilFree` | The rest of the current job plus the rest of the paused job. |
| `forecast` | Plays the queue forward: the mechanic who is free first takes their next job, again and again. |
| `readyRange` | The "about 13:40 to 14:20" shown to the customer. |
| `learnEstimate` | Moves an estimate 30% of the way towards the time a job really took. |

### When a long job may pause

The scheduler looks at the waiting quick jobs (20 minutes or less), highest score first. It asks
a mechanic to pause only when all of this is true:

1. No suitable mechanic is free within 15 minutes. A job past its estimate counts as nearly
   finished, but only until it is more than 15 minutes late. After that nobody waits for it.
2. The mechanic is on duty and has the skills.
3. Their current job is running and its estimate is at least 60 minutes.
4. They have no other paused job.
5. They have worked at least 30 minutes since they started or resumed.
6. The budget left covers the quick job plus 5 minutes for stopping and restarting.
7. They are not looking at another question, and did not say no in the last 15 minutes.

If several mechanics fit, the one with the most budget left is asked. After the quick job the
mechanic must return to the paused job. It never goes back to the queue.

A mechanic whose own long job is past its estimate can be asked to pause too: the other rules
still apply, and the mechanic can say no.

A quick job that takes longer than planned can push a pause slightly over the budget. The long
job then has no budget left and cannot be interrupted again.

## An example worked by hand

Two mechanics, M1 and M2, both with every skill. At 10:00, M1 starts a 180-minute job and M2 a
45-minute job. Three more jobs arrive:

| Job | Arrives | Estimate |
|---|---|---|
| A | 10:05 | 120 min |
| C | 10:20 | 40 min |
| B | 10:30 | 15 min |

**10:30.** B is a quick job. Should M1 pause? M2 is free at 10:45, which is within 15 minutes, so
nobody is asked.

**10:45.** M2 is free. The scores are:

| Job | Waited | Score |
|---|---|---|
| A | 40 | (40 + 120) / 120 = 1.33 |
| C | 25 | (25 + 40) / 40 = 1.63 |
| B | 15 | (15 + 15) / 15 = **2.00** |

M2 gets B. At the same moment the forecast plays the rest of the queue forward:

- M2 finishes B at 11:00. Now A scores (55 + 120) / 120 = 1.46 and C scores (40 + 40) / 40 =
  2.00. M2 takes C, from 11:00 to 11:40.
- At 11:40, M2 is free before M1 (13:00) and takes A, from 11:40 to 13:40.

The owner of A sees "about 13:40 to 14:19". The end of the range adds A's interruption budget
(20% of 120 = 24 minutes) and a buffer of 15 minutes.

**11:10.** A 20-minute job D arrives. M2 is busy with C for 30 more minutes, so nobody is free
soon. Check M1:

- the job is running, and 180 minutes is at least 60
- M1 has worked 70 minutes, which is at least 30
- the budget is 20% of 180 = 36 minutes, and D needs 20 + 5 = 25

M1 is asked, says yes and pauses. Stopping and restarting takes 5 minutes and D takes 20, so M1
resumes at 11:35. The long job now ends at 13:25 instead of 13:00, and has 36 - 25 = 11 minutes
of budget left. No 20-minute job can interrupt it again.

A test checks every number of this example.

## The simulator

The simulator compares four algorithms: First Come First Served (FCFS), Shortest Job First (SJF),
HRRN, and HRRN with interruptions. It plays five working days for two mechanics, minute by minute.

It is fair for these reasons:

- **The same jobs for all four.** The jobs come from a random generator that starts from a seed.
  The same seed always gives the same jobs.
- **The same code.** The simulator calls the functions of `scheduler.js`. Only the rule that picks
  the next job is exchanged. HRRN uses the function of the live system.
- **Many weeks, not one.** The results are averages over 50 seeds.
- **Hidden real times.** A job really takes 0.8 to 1.3 times its estimate. The algorithms see only
  the estimate, as in a real garage.
- **Interruptions cost time.** Each one costs 5 minutes, before the quick job starts. So the
  customer of the quick job waits for them too.

The results of 50 seeds with the mechanics planned to be 85% busy, in minutes:

| | FCFS | SJF | HRRN | HRRN + interruptions |
|---|---|---|---|---|
| Average wait, all jobs | 109 | 56 | 67 | 59 |
| Average wait, quick jobs | 111 | 27 | 39 | 17 |
| Average wait, long jobs | 106 | 134 | 136 | 144 |
| Turnaround, long jobs | 299 | 327 | 328 | 352 |
| Longest wait in a run | 363 | 665 | 395 | 419 |
| Forecast error | 17 | 32 | 25 | 34 |

What they show:

- Quick jobs wait much less with HRRN than with FCFS, and least with interruptions.
- SJF has the lowest average wait, but its longest wait is far worse.
- Nothing is free. With interruptions, long jobs take longer from arrival to finish, and the
  forecast is less exact.

What to keep in mind: the simulated mechanics always agree to pause, everyone can do every job,
and nobody has a deadline. The garage starts empty and some work is left after the week, so the
measured utilisation (77%) is below the planned 85%
([the numbers](viva.md#results)).

## Related files

- `server/src/scheduler/scheduler.js`: the algorithm
- `server/src/scheduler/clock.js`: working minutes
- `server/src/scheduler/defaultSettings.js`: the starting values of all settings
- `server/src/simulator/workload.js`, `random.js`: the jobs of a simulated week
- `server/src/simulator/algorithms.js`: the four algorithms
- `server/src/simulator/simulate.js`: one simulated week
- `server/src/simulator/measures.js`, `compareAlgorithms.js`: the results
- `server/tests/`: `scheduler`, `interruptions`, `clock`, `simulator` and `algorithmExample` tests
