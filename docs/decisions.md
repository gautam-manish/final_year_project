# Decisions

Choices made while building, and why. Newest at the end of each part.

## Setup

- **`bcryptjs` instead of `bcrypt`.** It does the same work in plain JavaScript, so it installs
  on any computer without a compiler.
- **The database container uses port 27018.** The usual port 27017 may already be taken by
  another MongoDB on the same computer.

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
