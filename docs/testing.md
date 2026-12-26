# Testing

The automated tests check the rules one by one (`npm test`). This page records the other half: the
project was cloned from GitHub into an empty folder and used the way a garage worker and an
examiner would.

## How it was tested

- On Linux with Node 25.2.1 and Chrome. Windows and macOS were not tried.
- With the ports 4050 and 5150 and the database `garageflow_tester1` instead of the usual ones.
- The database container was already running, so `docker compose up` and `stop` were not run
  (case 27 ran them).
- In a browser with two roles side by side, one step at a time, and with scripts that click through
  the real pages in a headless Chrome.
- On 26 December 2026 (project dates), up to commit `4870ebf`; the later fixes
  were tried on their own commits. The code in `main` at `bb3ba35` is the same as on the last of them.

## Test cases

| # | Area | What was done | Result |
|---|---|---|---|
| 1 | Fresh start | Clone, `npm run setup`, `npm run seed` twice, `npm run dev` | Pass |
| 2 | Get new code | `git pull` and `npm run setup` on a used folder | Pass: `server/.env` kept |
| 3 | Automated tests | `npm test` from the clone | Pass: 206 tests, 207 with the later fixes |
| 4 | Roles | Every address called with the wrong role and signed out | Pass |
| 5 | Wrong input to the server | Missing and wrong values, broken JSON, very large body, unknown ids, injection in the sign-in | Pass |
| 6 | Life of a job | Diagnosis, approve, decline, cancel, start, done, resume, steps in the wrong order | Pass |
| 7 | The same button twice | Done, start, resume, approve, pay, answer to the pause question | Pass: the second one is refused |
| 8 | Last part | Five jobs ask for one part at the same moment | Pass: one gets it, four wait |
| 9 | Stock | Cancel passes the part to the oldest waiting job, two stock-ins at once | Pass |
| 10 | Interruption | Pause now, later, not safe to stop, another mechanic's question, resume | Pass |
| 11 | Mechanics | Same email twice, short password, deactivated, nobody on duty, a skill nobody has | Pass |
| 12 | Bills | Diagnosis with repair, declined repair, discount limits, cancelled job | Pass |
| 13 | Walkthrough | All 18 steps as written | Pass |
| 14 | Simulator | 50 weeks at 85%, the table against the CSV file | Pass |
| 15 | Every page and button | Add, edit, remove, search and filter, each form also sent empty | Failed at first, see failure 9 |
| 16 | Very long input | Names, plates and words of 100 letters | Failed at first, see failures 6 and 7 |
| 17 | Screen widths | Every page at 360, 390, 768 and 1280 pixels | Failed at first with long input only (6 and 7) |
| 18 | Server stopped | Pages open while the app is stopped, then started again | Pass: a plain message and "Try again" |
| 19 | Signed out in another tab | Save a form afterwards | Pass: the sign-in page comes |
| 20 | Back button and reload | Back after signing out, back and reload with a dialog open | Pass: nothing saved twice |
| 21 | Keyboard only | Manager: sign in, register a job, close a dialog with Escape | Pass |
| 22 | Closed garage | Saturday night with the normal hours: queue, ready times, finishing a job | Pass: ready times move to Sunday |
| 23 | Full day | Jobs arrive on top of the demo and are worked until every one is billed | Pass: 27 finished that day, none left open |
| 24 | Numbers on screen | Scores, ready times, bill totals, stock and dashboard against the database | Pass |
| 25 | Printing a bill | The page printed to a PDF by Chrome | Pass: only the bill |
| 26 | Started twice | `npm run dev` while it is already running, tried again at `bb3ba35` | Pass: the server says port 4050 is in use, Vite says another dev process is running (with a long trace of its own) |
| 27 | Fresh start with an empty database | Walkthrough Part 1 and all 18 steps from a new clone of `476d8e3`, on a new database volume and the usual ports, then "Get new code later" | Pass: 217 tests, data kept after stop and start. One failure: on the comparison page the number beside the longest bar broke onto two lines; fixed, and seen again at `9a0b704` |

Case 27 was run on Linux in a Chromium browser, the mechanic at `127.0.0.1` so that both sign-ins
stayed. The three programs and the MongoDB image were already installed. Printing was checked
through the print styles only, and "Download as CSV" was not pressed.

In case 23 the arrivals were registered through the server's addresses; everything else was done
on the pages.

## Failures that were found

Ten failures were found this way: four in the first round, on the server (1 to 4), five in the
second, on the pages (5 to 9), and one more in the fix for the ninth, before it was merged (10).

Each fixed one was tried again with the same steps. Where a picture has two parts, the first one
(left, or top) is before the fix and the second one after it.

| # | What happened | State |
|---|---|---|
| 1 | The plate `BA78PA9043` could be registered although `BA 78 PA 9043` existed | Fixed |
| 2 | Two bill requests at once: the second answered "already used" instead of "already billed" | Fixed |
| 3 | Minutes had no upper limit, so a typing mistake gave ready times years away | Fixed |
| 4 | With the database off, `npm run seed` and the server printed a long error | Fixed |
| 5 | "Save settings" with a wrong value higher up showed nothing, so it looked saved | Fixed |
| 6 | A provincial number plate was cut off on the mechanic's phone | Fixed |
| 7 | A long word without spaces pushed the page wider than the window | Fixed |
| 8 | The queue board did not show which vehicle a mechanic is on when the job is short | Fixed |
| 9 | "engine oil" could be added beside "Engine oil", and the stock was split | Fixed |
| 10 | With such doubles already saved, the fix for 9 stopped the server, and `npm run seed -- --reset` stopped before deleting them | Fixed |

![Failure 1, before and after](images/testing/plate-twice.png)

![Failure 3, before and after](images/testing/huge-minutes.png)

![Failure 5, before and after](images/testing/settings-save.png)

![Failure 6, before and after](images/testing/plate-phone.png)

![Failure 7, before and after](images/testing/long-word.png)

![Failure 8, before and after](images/testing/queue-board.png)

![Failure 9, before and after](images/testing/part-twice.png)

Failure 10 has no picture. Over such doubles the server and `npm run seed` now stop with two lines
that name the collection and give the command that starts again.

## Noticed, not changed

A customer's deadline that cannot be met is accepted without a warning, although the ready time on
the same screen is later than the deadline. The specification does not ask for a warning.

## Not checked

- Windows and macOS, Firefox and Safari, a screen reader.
- MongoDB Atlas.
- A real printer.
- The mechanic's pages with the keyboard only.
- Several real days in a row, such as a job left unfinished overnight.

## Related files

- [Documentation index](README.md)
- [Walkthrough](walkthrough.md)
- `server/tests/`: the automated tests
