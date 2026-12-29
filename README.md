# Neighbourhood Waste Pickup Schedule

VERSEHACK 1.0 prototype for Monday Lin Paing Kee. Local demo only. Do not submit this zip from this packaging step.

Residents miss pickups because the ward calendar lives on a notice board, a chat forward, and a paper stuck to the fridge. This app shows the next pickup for a street, the waste type, and a simple missed-pickup report.

## Requirements

- Node.js 18 or newer
- No paid API key
- No database server

## Run locally

From the unzipped folder:

```bash
cd 14-versehack-neighbourhood-waste-pickup
npm install
npm start
```

`npm install` is optional because this project uses only the Node.js standard library.

Then open:

- URL: http://127.0.0.1:3014
- Port: 3014

To use another port:

```bash
PORT=4014 npm start
```

## Seeded demo data

On first start the server copies `data/seed.json` to `data/state.json`. The demo ward is **Maple Lane Ward**, with four streets, a weekly calendar, and one holiday note.

Use **Reset demo data** to restore the seed.

## Main workflow

1. Open http://127.0.0.1:3014
2. Choose a street such as **Maple Lane**
3. Read the next pickup and the week calendar
4. File a missed-pickup report
5. Confirm the report appears in the ward list

## Presentation brief

Round 1 of VERSEHACK 1.0 asks for a presentation of at most 8 slides. This zip includes:

- `docs/presentation-brief.pdf` — presentation brief PDF
- `docs/presentation-brief.html` — source used to produce the PDF

## What this prototype does not do

- It does not dispatch a real municipal crew
- It stores reports only on this machine
- It is a local prototype, not a submitted hackathon entry

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/neighbourhood-waste-pickup/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.
