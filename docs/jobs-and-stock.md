# Jobs and stock

## Job status

```mermaid
stateDiagram-v2
    [*] --> READY: all parts reserved
    [*] --> WAITING_PARTS: parts are short
    [*] --> WAITING_APPROVAL: repair from a diagnosis
    WAITING_APPROVAL --> READY: customer approves
    WAITING_APPROVAL --> WAITING_PARTS: approved, parts short
    WAITING_PARTS --> READY: stock becomes free
    READY --> ASSIGNED: scheduler picks a mechanic
    READY --> IN_PROGRESS: quick job accepted
    ASSIGNED --> IN_PROGRESS: Start
    IN_PROGRESS --> PAUSED: mechanic pauses
    PAUSED --> IN_PROGRESS: Resume
    IN_PROGRESS --> DONE: Done or diagnosis sent
    WAITING_APPROVAL --> CANCELLED: decline or cancel
    WAITING_PARTS --> CANCELLED: cancel
    READY --> CANCELLED: cancel
    ASSIGNED --> CANCELLED: cancel
    DONE --> [*]
    CANCELLED --> [*]
```

This table is written once, in `services/jobStatus.js`. Any other change is refused with
HTTP 409. Every change is added to the job's `history` with the time and the person.

## A diagnosis and its repair

A diagnosis is a job of 30 minutes with no parts. When the mechanic sends the result, the
diagnosis is `DONE` and a repair job `GF-0007-R` is created in `WAITING_APPROVAL`. The repair
keeps the diagnosis job's `arrivedAt`, so the customer does not lose their place in the queue.

## Stock: an example

The shelf has **1 clutch plate**: `onHand 1, reserved 0`, so 1 is available.

1. Job GF-0001 (clutch repair) is registered. It reserves the plate: `onHand 1, reserved 1`.
2. Job GF-0002 needs one too. Available is `1 - 1 = 0`, so it becomes `WAITING_PARTS`.
3. A delivery of 1 arrives: `onHand 2`. The waiting job is tried again and reserves it:
   `reserved 2`, GF-0002 is `READY`.
4. GF-0001 is finished and used its plate: `onHand 1, reserved 1`. That is GF-0002's plate.

Three rules make this safe:

- **The check is inside the update.** MongoDB is told "add 1 to `reserved` *only if*
  `onHand - reserved` is at least 1". It cannot be answered from an old reading.
- **All or nothing.** The reservations of one job run in one transaction. If one part is
  short, the transaction is cancelled and the job waits with nothing reserved.
- **Two requests at once.** MongoDB lets only one transaction change a part at a time. The
  other one is run again, sees the new count and waits for parts.

| Event | What happens to stock |
|---|---|
| Register or approve | Reserve all parts, or none |
| Done | The mechanic confirms what was used: that is consumed, the rest released. More than reserved only if that much is free |
| Cancel | Everything reserved is released |
| Stock-in, cancel, done | `WAITING_PARTS` jobs are tried again, oldest `arrivedAt` first |

## Related files

- `server/src/services/jobStatus.js`, `jobQuote.js`, `jobs.js`, `jobWork.js`
- `server/src/services/reservation.js`, `waitingJobs.js`, `stock.js`
- `server/tests/stock.test.js`, `server/tests/jobs.test.js`
