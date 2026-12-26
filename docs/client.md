# The client

The pages are built with React and Vite, with React Router for the addresses and Tailwind CSS
for the look. They hold no rules of the garage: they show what the server answers and send forms.

## How a page gets its data

1. A page calls `useLoad('/parts')`. The hook asks `api.get('/parts')`, which sends
   `GET /api/parts`. Vite passes `/api` on to the server, so the login cookie simply works.
2. `useLoad` returns `{ data, error, reload }`. The page gives this to `<Loaded>`, which shows
   "Loading", the problem with a "Try again" button, or the page itself.
3. Pages that must stay up to date say how often: `useLoad('/queue', 10)` asks again 10 seconds
   after each answer. If one of these requests fails, the old data stays with a note above it.
4. After a change, the page calls `reload()`.

An error from the server always becomes an `ApiError` with a `message` for people. If the login has
run out (status 401), the sign-in page appears by itself.

## How a form works

`useForm(schema, firstValues, save)` holds the text of the fields. When the form is sent, a Zod
schema checks it and turns text into numbers and paisa. Only then `save` sends it. The server
checks again, and its messages appear beside the same fields. In both cases the page moves to the
first wrong field, so that a press on Save never seems to do nothing.

## Shared components (`client/src/components/`)

| Component | For |
|---|---|
| `Button`, `Field`, `CheckBox`, `Switch`, `ChoiceButtons`, `FormActions`, `ErrorText` | Forms |
| `Table`, `Facts`, `PageHeader`, `SearchBox` | Office pages |
| `Loaded` | Loading and error states. The empty state belongs to `Table` |
| `Dialog`, `ConfirmDialog` | The browser's own `<dialog>`: it keeps the keyboard inside and closes with Escape |
| `NumberPlate`, `StatusMark`, `StockLevel`, `JobLink` | A registration number, a status, a stock level, a job number |
| `DayBoard` | The working day as lanes, one row for each mechanic |
| `BarChart` | Lying bars for the comparison, plain HTML |

## The pages

| Page | What it shows |
|---|---|
| Queue | The day board, the waiting jobs in expected order, the jobs on hold. Asks again every 10 seconds |
| Why this order? | The formula, and the latest decisions with every job that was compared |
| New job | Vehicle, work, deadline, and beside them the ready range before anything is saved |
| All jobs, one job | Search and status filter; facts, parts, history and the buttons that fit the status |
| Bills, one bill | Who still has to pay; a sheet to print, with "Mark as paid" |
| Dashboard | Jobs done, average wait, told and real ready times, parts to buy |
| Algorithm comparison | The four algorithms as a table, as bars and as a CSV file |
| My work (mechanic) | The current job, a paused job, the next one; Start, Done, Resume, the diagnosis form and the question to pause |
| Customers | Search by name, phone or plate; one customer with their vehicles |
| Parts | Stock, reserved, free to use, warning level; one part with stock-in and its movements |
| Catalogue | Services with time, skills, parts and labour price |
| Mechanics | Skills, and who is on duty |
| Settings | Working hours and the numbers the scheduler uses |

Three of them, with the demo data:

![The queue: a lane for each mechanic, the waiting jobs and the job on hold](images/queue.png)

![A new job: the ready time is shown before the job is saved](images/new-job.png)

![One job, a paused clutch repair: facts, parts and history](images/job.png)

`App.jsx` gives each role its own pages. This is only for comfort: the server checks the role
again on every request.

## How the day board works

The server sends each mechanic's bars: `{ job, kind, from, to }`. The page has no scheduling logic.
`dayBoard.js` only turns a time into a place:

```
place in percent = (time - start of the board) / (length of the board) × 100
```

A bar from 10:00 to 11:00 on a board from 09:00 to 18:00 begins at 11.1% and is 11.1% wide. Solid
bars are work already done, dashed bars are expected, and the thin amber band is a pause. If the
garage is open for more than 10 hours, the board shows ten of them, always with the present.

A narrow bar has room for only the last four characters of the number, or for nothing. So the
full number of the vehicle in hand also stands under the mechanic's name.

## The bars of the comparison

Each small chart shows one measure. The longest bar leaves room for its number, the others are in
proportion, and all start at zero. Every bar has its number beside it, so nothing must be guessed.
Our own algorithm is green, also where it does worse than the others.

## The look

The idea is the job board of a good garage: ruled lines, plain paper and number plates.

- **One accent colour**, a dark green, marks the main button and what is chosen. Amber means
  waiting, red means cancel or short. Tailwind's own colours are switched off in `index.css`.
- **A registration number is always drawn as a small number plate**, because a garage knows a
  vehicle by its plate.
- **A status is a word, a shape and a colour**, so nobody depends on seeing colours.
- **Barlow** is the typeface. It was drawn from road signs and number plates, and it is installed
  with the project, so the app looks the same without the internet.
- **Tables and thin lines instead of cards**, because the office compares many rows.
- The manager's pages are made for a desk screen and still work on a phone. The mechanic's
  page is made for a phone.

## Related files

- `client/src/App.jsx`: the addresses; `client/src/layout/`: menu, sign-in state
- `client/src/api/client.js`, `client/src/hooks/`: data and forms
- `client/src/pages/`, `client/src/forms/`, `client/src/components/`
- `client/src/format.js`, `jobs.js`: dates, money and jobs in words
- `client/src/dayBoard.js`, `comparison.js`: the arithmetic of the day board, the measures and the CSV file
- [The server](server.md) lists every address the pages use
