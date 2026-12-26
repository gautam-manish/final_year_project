# Viva questions

Short answers, and the file to open for each. All simulator numbers are averages in minutes over
50 weeks, with mechanics planned to be 85% busy, as the comparison page shows them.

## The problem and the algorithm

**1. What problem does GarageFlow solve?**
A 10-minute job can wait hours behind a long repair, a garage cannot say when a vehicle will be
ready, and a missing part is found too late.
Open: [the specification](spec.md), section 2.

**2. What is HRRN?**
Highest Response Ratio Next, a CPU scheduling algorithm by Per Brinch Hansen. Each waiting job
scores `(waited + estimate) / estimate`, and the highest score goes next.
Open: `server/src/scheduler/scheduler.js`, `scoreOf` and `rankJobs`.

**3. Why HRRN and not Shortest Job First?**
SJF can postpone a long job again and again. In the simulator SJF has the lower average wait (56
against 67), but its longest wait is 665 minutes against 395.
Open: [the algorithm](algorithm.md#the-simulator).

**4. Why not First Come First Served?**
Quick jobs wait behind long ones: 111 minutes on average, against 39 with HRRN and 17 with HRRN
and interruptions.
Open: `server/src/simulator/algorithms.js`.

**5. Why can no job starve?**
The longer a job waits, the higher its score. Sooner or later it is higher than any new job's.
Open: `server/tests/scheduler.test.js`, test 2.

**6. Is the interruption part of HRRN?**
No. HRRN never stops a running job. The controlled interruption is our own rule on top, and so is
putting a customer's deadline first.
Open: `scheduler.js`, `findInterruption` and `canPauseFor`.

**7. When may a long job pause?**
The quick job is 20 minutes or less, nobody suitable is free within 15, the running job is 60
minutes or more, the mechanic has worked 30 minutes on it, has nothing else paused, and the pause
budget (20% of the estimate) covers the quick job and 5 minutes of changeover. The mechanic must
also say yes. A mechanic whose job is more than 15 minutes past its estimate does not count as
free soon.
Open: [diagrams](diagrams.md#may-a-long-job-pause-for-a-quick-one).

**8. Why does the mechanic have a choice?**
Only the person at the vehicle knows if it is safe to stop.
Open: `server/src/scheduler/pauseAndResume.js`.

**9. What stops one long job from being paused for ever?**
The budget. Each pause uses it up. A quick job that overruns can push it a little over; then the
long job cannot be paused again.
Open: `scheduler.js`, `interruptionBudget` and `budgetLeft`.

**10. What are working minutes?**
Time counted only while the garage is open, so a night is not waiting or working time.
Open: `server/src/scheduler/clock.js`.

**11. How is the ready time calculated?**
`forecast` plays the queue forward: the mechanic free first takes their next job, again and again.
The customer sees a range: the forecast, then up to the interruption budget and 15 minutes more.
Open: `scheduler.js`, `forecast` and `readyRange`.

**12. How does the system learn better times?**
After a job with exactly one service: `new = 0.3 × actual + 0.7 × old`, with `actual` kept between
half and twice the old value.
Open: `scheduler.js`, `learnEstimate`; `server/src/services/learning.js`.

**13. Did you use a scheduling library?**
No. Every algorithm is written by hand. `scheduler.js` is pure: it reads no database and no clock,
so it can be tested alone and used by both the live system and the simulator.
Open: `server/package.json` (the whole list of packages), `scheduler.js`.

## Results

**14. How is the comparison fair?**
All four algorithms get the same jobs from a seeded random generator, over 50 weeks. The real
working time is hidden from them. Each interruption costs 5 minutes.
Open: `server/src/simulator/workload.js`, `simulate.js`.

**15. What do the results show?**

| | FCFS | SJF | HRRN | HRRN + interruptions |
|---|---|---|---|---|
| Average wait, all jobs | 109 | 56 | 67 | 59 |
| Average wait, quick jobs | 111 | 27 | 39 | 17 |
| Average wait, long jobs | 106 | 134 | 136 | 144 |
| Arrival to finish, long jobs | 299 | 327 | 328 | 352 |
| Longest wait in a run | 363 | 665 | 395 | 419 |
| Forecast error | 17 | 32 | 25 | 34 |

Our method gives quick jobs by far the shortest wait.
Open: [the algorithm](algorithm.md#the-simulator).

**16. Where is your method worse?**
Long jobs wait longer (144) and finish later (352) than with plain HRRN or FCFS. The longest wait
is higher than with FCFS and HRRN. The forecast is the least exact (34), because a pause is not
known in advance. SJF still has a lower average wait over all jobs (56 against 59).

**17. Why were the mechanics 77% busy and not 85%?**
The jobs that arrive really are about 85% of the week's capacity (86.5% over the 50 seeds). But the
week starts with an empty garage, and about 9% of the capacity is worked after the five days are over.
Only work inside the week is counted.
Open: `server/src/simulator/simulate.js`, `measures.js`.

## The system

**18. Two people reserve the last part at the same time. What happens?**
The check is inside the update: add 1 to `reserved` only if `onHand - reserved` is at least 1, in
a transaction. MongoDB lets one of them change the part first. The other is run again, sees
nothing free, and its job becomes `WAITING_PARTS`.
Open: `server/src/services/reservation.js`; `server/tests/stock.test.js`.

**19. Why does MongoDB need a replica set?**
Transactions work only on a replica set. A transaction makes several changes happen together or
not at all. Ours is a replica set with one member.
Open: `docker-compose.yml`, `server/src/db.js`.

**20. What stops the scheduler giving one job to two mechanics?**
Runs happen one after another (a lock in memory), and a job is given only if it is still `READY`
inside the transaction.
Open: `server/src/scheduler/schedulerService.js`.

**21. How are passwords and sign-in protected?**
Passwords are stored as bcrypt hashes. After sign-in the server puts a signed token (JWT) in an
`httpOnly`, `sameSite` cookie, valid for 12 hours.
Open: `server/src/routes/authRoutes.js`, `middleware/auth.js`.

**22. What stops a mechanic using the manager's functions?**
The server checks the role on every request, not only the page. A mechanic can also act only on
their own jobs.
Open: `server/src/middleware/auth.js`; `server/tests/access.test.js`.

**23. Why is money stored in paisa?**
Whole numbers add without rounding errors.
Open: [the database](database.md), `server/src/services/billing.js`.

**24. What happens if the server restarts in the middle of a day?**
Jobs, questions and decisions are in the database. Only the lock is in memory, and the scheduler
runs again when the server starts.
Open: `server/src/index.js`, `scheduler/garage.js`.

**25. How did you test it?**
`npm test` runs Vitest: the scheduler and clock with no database, and the API with Supertest
against a real test database, including the examples of the specification.
Open: `server/tests/`.

## Limits

**26. What are the limits of the project?**

- One garage, and one server process (the lock is in its memory).
- Times are only as good as the estimates, and future arrivals are unknown.
- The forecast cannot know about future pauses. The range only leaves room for a long job's
  pause budget.
- The simulated mechanics always agree to pause, can do every job, and have no deadlines. The
  numbers are not measurements from a real garage.
- Learning uses only jobs with one service.
- The pages ask again every 10 seconds; nothing is pushed to them.
- It runs over plain http on one computer, with no limit on wrong sign-in attempts.
- No customer messages, online payment, suppliers or stock correction screen.

**27. What would you do next?**
Check the settings with a real garage, run it on real job times, add stock correction and a lock
after many wrong passwords.
Open: [ideas](ideas.md).

## Related files

- [The scheduling algorithm](algorithm.md), [diagrams](diagrams.md), [decisions](decisions.md)
- `server/src/scheduler/`, `server/src/simulator/`, `server/tests/`
