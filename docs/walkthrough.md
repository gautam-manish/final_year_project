# Walkthrough

Part 1 sets up GarageFlow on a fresh computer. Part 2 goes through the whole system in about
15 minutes.

Type the commands in **PowerShell** on Windows, or in **Terminal** on macOS and Linux.

This walkthrough was followed on Linux only. Windows, macOS, MongoDB Atlas and a real printer
have not been tried.

## Part 1: set up

### 1. Install three programs

| Program | Get it from | Notes |
|---|---|---|
| Git | <https://git-scm.com/downloads> | Keep the default choices in the installer |
| Node.js 22.22 or newer | <https://nodejs.org/en/download> | Take the LTS version. npm comes with it |
| Docker Desktop | <https://www.docker.com/products/docker-desktop/> | Runs the database. Start it after installing |

- **Windows:** Docker Desktop uses WSL 2. If its installer asks for it, accept and restart.
- **macOS:** choose the Docker download for your processor (Apple chip or Intel).
- **Linux:** you can use [Docker Engine](https://docs.docker.com/engine/install/) with the
  Compose plugin instead of Docker Desktop.

No Docker? See [without Docker](#without-docker-mongodb-atlas) below.

### 2. Check them

Open a new terminal window, so that it finds the new programs.

```bash
git --version
```

```bash
node --version
```

```bash
npm --version
```

```bash
docker compose version
```

Each prints a version number. The one from `node` must be 22.22 or higher.

### 3. Get the project

```bash
git clone https://github.com/gautam-manish/final_year_project.git
```

```bash
cd final_year_project
```

Run every command below in this folder.

### 4. Start the database

```bash
docker compose up -d
```

The first time, Docker downloads MongoDB, which takes a few minutes. Then check:

```bash
docker compose ps
```

Wait until the status says `healthy`, then go on.

### 5. Install, fill and run

```bash
npm run setup
```

This installs the server and the client and creates `server/.env`, which holds the settings and
the demo passwords.

```bash
npm run seed
```

This fills the database with demo data: sign-ins, customers, vehicles, services, parts and a week
of finished jobs.

`npm run seed` keeps the garage's real opening hours, so outside them (or on Saturday) waiting times
stand still. To try things at any hour, use `npm run demo -- --reset` (it deletes the data first).

```bash
npm run dev
```

Leave this window open: the app runs in it. It says `GarageFlow server on http://localhost:4000`
and shows the address of the pages. Open <http://localhost:5173> in a browser.

### 6. Sign in

| Who | Email | Password |
|---|---|---|
| Manager | manager@garageflow.test | manager-demo-2026 |
| Mechanic (general, engine) | ramesh@garageflow.test | mechanic-demo-2026 |
| Mechanic (general, electrical) | sita@garageflow.test | mechanic-demo-2026 |

These are made-up demo passwords from `server/.env.example`.

One browser can hold only one sign-in. For two roles at once, use two browsers, or one normal and
one private window.

### Stop, and start again the next day

Stop the app with `Ctrl+C` in the window of `npm run dev` (Windows may ask to terminate the job:
answer `Y`). Then stop the database:

```bash
docker compose stop
```

Your data stays. The next day, start Docker Desktop, go to the project folder and run:

```bash
docker compose up -d
```

```bash
npm run dev
```

To throw the data away and load the demo again (you then sign in again):

```bash
npm run seed -- --reset
```

### Get new code later

Stop `npm run dev` first: setup deletes `node_modules` and installs it again. Your
`server/.env` is kept.

```bash
git pull
```

```bash
npm run setup
```

### Run the tests

The database must be running. The tests use their own database, so your data stays.

```bash
npm test
```

### Without Docker: MongoDB Atlas

[MongoDB Atlas](https://www.mongodb.com/atlas) runs the database on the internet. Its free tier
is enough.

1. Make an account and create a **free** cluster.
2. Create a database user with a password of letters and numbers only. Other characters would
   need special writing in the address.
3. Under **Network Access**, allow your current IP address.
4. Press **Connect**, choose **Drivers**, and copy the connection string.

Run `npm run setup` first. Then open `server/.env` in an editor and replace the `MONGODB_URI`
line with your string. Put your own user, password and cluster address in it, and add the
database name `garageflow` before the `?`:

```text
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.abcde.mongodb.net/garageflow?retryWrites=true&w=majority
```

Skip the `docker compose` commands and continue with `npm run seed`.

### What can go wrong

| What you see | Why | What to do |
|---|---|---|
| `Cannot connect to the Docker daemon` (on Windows, `error during connect`) | Docker is not running | Start Docker Desktop, wait until it is ready, run the command again |
| `Cannot reach MongoDB` or `ECONNREFUSED` | The database is not running or not ready | `docker compose up -d`, then wait for `healthy` in `docker compose ps` |
| `Transaction numbers are only allowed on a replica set member or mongos` | `MONGODB_URI` points to a plain MongoDB without a replica set | Use the Docker database or Atlas |
| `node: bad option: --env-file=.env`, or `EBADENGINE` warnings | Node.js is too old | Install 22.22 or newer and open a new terminal |
| `port is already allocated` | Another program uses port 27018 | Stop that program or the other container |
| `Port 4000 is already in use`, `Port 5173 is already in use`, or `Found another Vite dev process` | The app is already running, or another program uses the port | Close the other window. To find the program, see below |
| PowerShell: `running scripts is disabled on this system` | Windows blocks the `npm` script | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use Command Prompt |
| `The database already has data` | `seed` never overwrites | Add `-- --reset` if you want a fresh start |

To find the program on a port in Windows (the last number of the line is its process number):

```powershell
netstat -ano | findstr :4000
```

On macOS and Linux:

```bash
lsof -i :4000
```

## Part 2: the whole system

You play two people: **Anita**, the manager, and **Ramesh**, a mechanic.

### Prepare

The demo makes a busy day. Stop `npm run dev` with `Ctrl+C`, then:

```bash
npm run demo -- --reset
```

```bash
npm run dev
```

Open two windows at <http://localhost:5173>: one for the manager and one private window (or another
browser) for Ramesh. Make Ramesh's window narrow, like a phone. Sign in as the manager first.
Keep Ramesh's window signed out until step 4.

Do steps 3 and 4 within a few minutes of each other: the question to the mechanic expires after
5 minutes. If you miss it, run the demo command again.

### The steps

| # | Who | What to do | What you see |
|---|---|---|---|
| 1 | Manager | Sign in. You are on **Queue** | The day of each mechanic: Ramesh is on a clutch repair (BA 12 CHA 5621), Sita on a full servicing. Two jobs wait, one is **On hold** for a part. Under each mechanic's name is the plate of the vehicle in hand |
| 2 | Manager | Press **Why this order?**, then **← Queue** | The score formula and the scheduler's latest decisions |
| 3 | Manager | **New job**. Search `9043`, click the plate BA 78 PA 9043, tick **Puncture repair**. Read the ready time, then press **Register job** | Before saving: **Ready time** "About … to …", the minutes of work and the price. After saving: the job page, **Ready to start** |
| 4 | Ramesh | Sign in | **Can you pause for a quick job?** Press **Pause now**. The puncture is now his current job, the clutch repair is **Paused** |
| 5 | Manager | Open **Queue** | Ramesh is "Working, one paused", with the puncture's plate under his name and an amber band under the quick job |
| 6 | Ramesh | **Done**. In **What did you use?** change the patches to 2, then **Finish job** | The puncture is finished. The clutch repair waits for him |
| 7 | Ramesh | **Resume** | He is back on the clutch repair. A paused job is never forgotten and nothing else comes first |
| 8 | Manager | **New job**: search `7752`, click the plate, choose **Needs diagnosis**, write "Does not start in the morning". Tick **The customer must have it back by a certain time**, and in **Must be ready by** choose the time now in Nepal **plus 30 minutes**, press **Register job**. Open **Queue** | The diagnosis is first in the waiting list, with "needed by …" |
| 9 | Ramesh | Pretend the clutch repair is finished: **Done**, then **Finish job** | His next job is the **Diagnosis**: the deadline puts it before jobs that waited longer |
| 10 | Ramesh | **Start**, then **Write what you found**: "Spark plug cable is damaged", Repair time `20`, Labour price `200`. Press **Finish diagnosis** | The diagnosis is finished and he gets another job. A repair now waits for the customer |
| 11 | Manager | **All jobs**, open the job of BA 61 PA 7752 whose number ends in **-R**, press **Customer approves** | From **Waiting for approval** to **Ready to start** |
| 12 | Manager | **Parts**, click **Clutch plate**, **Add stock**, type `1`, **Add to stock** | **Movements** shows +1 came in and −1 reserved for the waiting job. On **Queue**, **On hold** is gone |
| 13 | Ramesh | **Start**, **Done**, **Finish job** until **Repair after diagnosis** appears, then finish it too. The parts list in **What did you use?** is what goes on the bill | One or two jobs come first. The repair has the same deadline, and jumps ahead of the others only once it must start to meet it |
| 14 | Manager | **All jobs**, open the **Diagnosis** of BA 61 PA 7752, press **Make bill**, then **Make bill** again (discount 0) | One bill with the lines **Diagnosis** and **Repair labour** |
| 15 | Manager | **Mark as paid**, confirm. Try **Print** | "Paid on …". Only the bill is printed |
| 16 | Manager | **Dashboard** | Jobs done today, average wait, unpaid bills, promised and real ready times, parts to buy. Jobs show "early" because you pressed Done after seconds |
| 17 | Manager | **Catalogue** | Some times have changed, for example the clutch repair: the system [learns from real times](algorithm.md) |
| 18 | Manager | **Algorithm comparison**, leave **85% busy** and 50 weeks, press **Compare** | A table and bars for four algorithms, and **Download as CSV** ([what the numbers mean](algorithm.md#the-simulator)) |

### After the demo

The demo changed the opening hours so that it works at any time of day. To get the normal hours
back (09:00 to 18:00, Saturday closed), set them on the **Settings** page or run
`npm run seed -- --reset`.

## Related files

- [Documentation index](README.md)
- `package.json`: the commands; `scripts/setup.js`, `scripts/dev.js`
- `docker-compose.yml`: the database
- `server/.env.example`: the settings and demo passwords
- `server/src/seed/seed.js`, `demo.js`: the demo data and the busy day
