# The live scheduler

[algorithm.md](algorithm.md) explains how the best job is found. This page explains how the running
system uses that: when it runs, how it saves the result, and what happens when a mechanic is asked
to pause.

## One run

`scheduler.js` only thinks. It cannot read or save anything. `schedulerService.js` does the rest:

1. **Load** the garage (`garage.js`): settings, mechanics, jobs that are ready or in hand, open
   questions. Dates become working minutes and ids become text.
2. **Close or repeat questions** whose time has come.
3. **Set the first quote** of jobs that are ready for the first time.
4. **Give jobs to free mechanics**, and write down why in the decision log.
5. **Withdraw questions** that make no sense any more.
6. **Ask a mechanic to pause**, if the rules find a quick job worth it.

## When it runs

After every change: a job is registered, approved, started, done, resumed or cancelled, a question is
answered, stock arrives, a mechanic or a setting changes. The other services do not know the
scheduler. They call `announceChange()`, and the scheduler listens there.

It also runs every 60 seconds, because some rules depend on time alone. For example, a mechanic may
be asked once they have worked for 30 minutes, and nobody presses a button at that moment.

## Why a job is never given out twice

- **One run at a time.** `inTurn()` puts each piece of work behind the one before it. Answers,
  Resume and a mechanic going off duty use the same line, so they never mix with a run.
- **A check at the moment of saving.** The manager may cancel a job between loading and saving. So
  the job is read again inside a transaction and is only given out if it is still `READY`.

## A question to a mechanic

The messages between the pages and the server are in the
[interruption diagram](diagrams.md#an-interruption-message-by-message).

```mermaid
stateDiagram-v2
    [*] --> PENDING: a quick job waits
    PENDING --> DEFERRED: "Need 5 minutes"
    DEFERRED --> PENDING: 5 minutes later, asked once more
    PENDING --> ACCEPTED: "Pause now"
    PENDING --> DECLINED: "Not safe to stop"
    PENDING --> EXPIRED: no answer for 5 minutes
    PENDING --> CANCELLED: no longer needed
    DEFERRED --> CANCELLED: no longer needed
```

- **Pause now.** Minutes may have passed, so the rules are checked again. Then, in one transaction,
  the long job becomes `PAUSED` and the quick job `IN_PROGRESS`.
- **Need 5 minutes.** Possible once. The second time the mechanic chooses yes or no.
- **Not safe to stop**, or no answer. This mechanic is not asked again for 15 minutes. The run that
  follows may ask another mechanic.
- **No longer needed.** Another mechanic became free and got the quick job, the quick job was
  cancelled, the long job is finished, or the garage has closed.

## The return rule

A mechanic with a paused job is not free, so the scheduler gives them nothing. After the quick job
they press Resume. The time from Pause to Resume is added to `pausedMinutes`, which uses up the
interruption budget. The time before the pause is kept in `workedMinutes`.

Example: a 180-minute job starts at 10:00, pauses at 10:45 and resumes at 11:05. It has 45 minutes
of work and 20 minutes of pause. The budget was 36 minutes, so 16 are left. It ends at 13:20.

## Ready times

- The **live forecast** is calculated each time a page asks for it. It is never saved, so it cannot
  be out of date.
- The **first quote** is saved once, in `quotedReadyFrom` and `quotedReadyTo`. It is what the
  customer was told, and later it is compared with the real time.

## The demo

`npm run demo -- --reset` makes a busy day in which a puncture repair causes a question to a
mechanic. The [walkthrough](walkthrough.md#part-2-the-whole-system) goes through it step by step.

## Related files

- `server/src/scheduler/schedulerService.js`: the lock and the run
- `server/src/scheduler/garage.js`: from the database to the scheduler's shapes
- `server/src/scheduler/prompts.js`: asking, expiring and withdrawing questions
- `server/src/scheduler/pauseAndResume.js`: the three answers and Resume
- `server/src/scheduler/readyTimes.js`: the forecast as dates, and the first quote
- `server/src/scheduler/queueView.js`, `dayBars.js`: the queue page and its day board
- `server/src/scheduler/myWork.js`: the mechanic's page
- `server/src/models/Prompt.js`, `Decision.js`
- `server/src/seed/demo.js`: the busy day
- `server/tests/interruptionDay.test.js`, `questions.test.js`, `queue.test.js`
