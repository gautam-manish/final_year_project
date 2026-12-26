# Diagrams

GitHub draws these from the text below (Mermaid). They follow the code.

## Who can do what (use cases)

```mermaid
flowchart LR
    manager([Manager])
    mechanic([Mechanic])
    subgraph GarageFlow
        direction TB
        records("Keep customers, vehicles, services, parts and mechanics")
        register("Register a job and tell the ready time")
        approve("Record approval or refusal of a repair, cancel a job")
        stock("Add delivered stock")
        queue("See the queue and why this order")
        bill("Make a bill and mark it paid")
        results("See the dashboard and compare algorithms")
        settings("Change the settings")
        own("See own current, paused and next job")
        work("Start and finish a job, say which parts were used")
        diagnose("Write the result of a diagnosis")
        answer("Answer the question to pause, resume")
    end
    manager --- records
    manager --- register
    manager --- approve
    manager --- stock
    manager --- queue
    manager --- bill
    manager --- results
    manager --- settings
    mechanic --- own
    mechanic --- work
    mechanic --- diagnose
    mechanic --- answer
```

Customers have no sign-in. The server checks the role on every request.

## The database (ER)

```mermaid
erDiagram
    CUSTOMER ||--o{ VEHICLE : owns
    CUSTOMER ||--o{ JOB : "asks for"
    VEHICLE ||--o{ JOB : "is worked on in"
    JOB }o--o{ SERVICE : "is made of"
    JOB |o--o| JOB : "diagnosis leads to repair"
    SERVICE }o--o{ PART : needs
    JOB }o--o{ PART : uses
    PART ||--o{ STOCKMOVEMENT : "has history"
    JOB |o--o{ STOCKMOVEMENT : causes
    USER |o--o{ JOB : "works on"
    CUSTOMER ||--o{ BILL : pays
    JOB ||--o| BILL : "visit billed by"
    USER ||--o{ PROMPT : "is asked"
    JOB ||--o{ PROMPT : "quick job or long job"
    USER ||--o{ DECISION : "gets work by"
    JOB ||--o{ DECISION : "chosen in"
```

`SETTINGS` and `COUNTER` are not linked to anything. [The database](database.md) says what each
collection holds.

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
    IN_PROGRESS --> PAUSED: Pause now
    PAUSED --> IN_PROGRESS: Resume
    IN_PROGRESS --> DONE: Done or diagnosis sent
    WAITING_APPROVAL --> CANCELLED: decline or cancel
    WAITING_PARTS --> CANCELLED: cancel
    READY --> CANCELLED: cancel
    ASSIGNED --> CANCELLED: cancel
    DONE --> [*]
    CANCELLED --> [*]
```

This table is written once, in `server/src/services/jobStatus.js`. Any other change is refused
with HTTP 409. Every change is added to the job's history with the time and the person.

## The scheduler

### One run

A run starts after every change in the garage and once a minute.

```mermaid
flowchart TD
    start([A change, or 60 seconds have passed]) --> lock["Wait for the run before (the lock)"]
    lock --> load["Load settings, mechanics, jobs and open questions"]
    load --> times["Expire or repeat questions whose time has come"]
    times --> quote["Save the first ready time of new jobs"]
    quote --> assign["Give each free mechanic their best job"]
    assign --> withdraw["Withdraw questions that make no sense now"]
    withdraw --> ask["Ask a mechanic to pause, if the rules allow"]
    ask --> done([End])
```

### Which job does a free mechanic get?

```mermaid
flowchart TD
    ready["Jobs that are READY and match the mechanic's skills"] --> any{Any job?}
    any -- no --> idle([The mechanic stays free])
    any -- yes --> urgent{"Must a job start now to meet the customer's deadline?"}
    urgent -- yes --> first(["The one with the earliest latest start"])
    urgent -- no --> hrrn(["The highest score: (waited + estimate) / estimate"])
```

A tie goes to the earlier arrival, then the lower job number.

### May a long job pause for a quick one?

The quick jobs (20 minutes or less) are tried one by one, highest score first.

```mermaid
flowchart TD
    quick["A quick job is waiting and nobody is being asked about it"] --> soon{"Is a suitable mechanic free within 15 minutes?"}
    soon -- yes --> wait([Ask nobody, the job waits])
    soon -- no --> fit{"Does a mechanic pass every rule below?"}
    fit -- no --> wait
    fit -- yes --> ask(["Ask the one whose long job has the most pause minutes left"])
```

The rules: on duty and skilled; working on a job of 60 minutes or more; no paused job already;
30 minutes of work since starting or resuming; enough pause budget for the quick job plus 5
minutes; no other question open, and no "no" in the last 15 minutes.

## An interruption, message by message

```mermaid
sequenceDiagram
    actor Manager
    participant Server
    participant Database
    actor Mechanic
    Manager->>Server: Register a puncture repair
    Server->>Database: Reserve the part, save the job as READY
    Server->>Server: Scheduler run finds someone to ask
    Server->>Database: Save the question (PENDING)
    Mechanic->>Server: The page asks for work every 10 seconds
    Server-->>Mechanic: Can you pause for a quick job?
    alt Pause now
        Mechanic->>Server: ACCEPT
        Server->>Server: Check the rules again
        Server->>Database: One transaction, long job PAUSED, quick job IN_PROGRESS
        Mechanic->>Server: Done (the quick job)
        Mechanic->>Server: Resume (the long job)
        Server->>Database: Long job IN_PROGRESS, add the paused minutes
    else Need 5 minutes
        Mechanic->>Server: LATER
        Server->>Database: DEFERRED, ask once more after 5 minutes
    else Not safe to stop, or no answer for 5 minutes
        Mechanic->>Server: DECLINE
        Server->>Database: DECLINED or EXPIRED, leave this mechanic alone for 15 minutes
    end
```

The numbers above are the starting values of the settings.

## Related files

- `server/src/routes/`, `server/src/middleware/auth.js`: who may call what
- `server/src/models/`: the collections
- `server/src/services/jobStatus.js`: the job statuses
- `server/src/scheduler/schedulerService.js`, `scheduler.js`, `prompts.js`, `pauseAndResume.js`
- [The scheduling algorithm](algorithm.md), [the live scheduler](live-scheduler.md)
