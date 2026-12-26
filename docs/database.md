# The database

MongoDB with Mongoose. Every collection has `createdAt` and `updatedAt`. Money is a whole
number of **paisa** (NPR 650 is stored as `65000`), so sums never have rounding errors.

## How the collections are linked

```mermaid
erDiagram
    CUSTOMER ||--o{ VEHICLE : owns
    CUSTOMER ||--o{ JOB : "is billed for"
    VEHICLE ||--o{ JOB : "is worked on in"
    JOB }o--o{ SERVICE : "is made of"
    JOB |o--o| JOB : "diagnosis leads to repair"
    SERVICE }o--o{ PART : needs
    JOB }o--o{ PART : uses
    PART ||--o{ STOCKMOVEMENT : "has history"
    JOB ||--o{ STOCKMOVEMENT : causes
    USER ||--o{ JOB : "works on"
    CUSTOMER ||--o{ BILL : pays
    JOB ||--o| BILL : "visit billed by"
```

`SETTINGS` and `COUNTER` are not linked to anything.

## The collections

| Collection | Holds | Why it is made this way |
|---|---|---|
| `users` | Manager and mechanics: email, password hash, role, skills, on duty | One collection, because both sign in the same way. The hash is never sent to a page |
| `customers` | Name, phone, address | |
| `vehicles` | Customer, bike or car, registration number, make, model | The registration number is unique and stored in capitals with single spaces |
| `services` | The catalogue: estimate, skills, parts, labour price | The parts list is inside the service, because it is always read with it |
| `parts` | Name, unit, `onHand`, `reserved`, reorder level, price | Two numbers: what is on the shelf and how much of it is already promised. Available = `onHand - reserved` |
| `stockmovements` | One line for every change of stock | So the manager can see why a count is what it is |
| `jobs` | One job card | Estimate, skills, part prices and labour price are **copied** in, so changing the catalogue later does not change an old job. Each part line has the planned, reserved and used quantity. The status history is inside the job |
| `bills` | Bill number, the visit's first job, lines, discount, total, paid or not | Lines are copied from the jobs. The first job is unique, so a visit cannot be billed twice |
| `settings` | One document with the garage's rules and hours | Passed to the scheduler, so no rule is written into the code |
| `counters` | The last job number and bill number | Lets MongoDB hand out each number only once |

Customers, vehicles, services, parts and mechanics have an `active` field. A record that
something else refers to is switched off instead of deleted, so old jobs can still show it.

## Why transactions

Some actions change several documents that must agree. Reserving parts changes two or more
parts, adds movement lines and saves the job. If the server stopped halfway, or a second
request came in between, the counts would be wrong. A **transaction** makes all of these
changes happen together or not at all. MongoDB only allows transactions on a *replica set*,
which is why `docker-compose.yml` starts MongoDB as a replica set with one member.

## Related files

- `server/src/models/` (one file per collection)
- `server/src/db.js` (connection and `inTransaction`)
- `server/src/seed/` (demo data)
