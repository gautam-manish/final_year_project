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
checks again, and its messages appear beside the same fields.

## Shared components (`client/src/components/`)

| Component | For |
|---|---|
| `Button`, `Field`, `CheckBox`, `Switch`, `ChoiceButtons`, `FormActions` | Forms |
| `Table`, `Facts`, `PageHeader`, `SearchBox` | Office pages |
| `Loaded` | Loading and error states. The empty state belongs to `Table` |
| `Dialog`, `ConfirmDialog` | The browser's own `<dialog>`: it keeps the keyboard inside and closes with Escape |
| `NumberPlate`, `StatusMark`, `StockLevel` | A registration number, a status, a stock level |

## The pages

| Page | What it shows |
|---|---|
| Customers | Search by name, phone or plate; one customer with their vehicles |
| Parts | Stock, reserved, free to use, warning level; one part with stock-in and its movements |
| Catalogue | Services with time, skills, parts and labour price |
| Mechanics | Skills, and who is on duty |
| Settings | Working hours and the numbers the scheduler uses |

`App.jsx` gives each role its own pages. This is only for comfort: the server checks the role
again on every request.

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
- [The server](server.md) lists every address the pages use
