# Lift Desk

An interactive 3D assembly guide for a single-motor electric standing desk. Follow 12 steps, inspect connections from different angles, and compare each animation with the photographed manual.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). The viewer bundles its dependencies and requires no build step. Progress is stored in the browser.

## Verify

With Node.js 22.12 or newer, run the checks for model transforms, rod alignment, manual pages and hardware quantities.

```sh
node verify.mjs
```

## Project layout

- `dist/model.js` constructs the 3D parts and defines assembly motion.
- `dist/render.js` draws the model using a canvas and depth buffer.
- `dist/app.js` handles navigation, labels, playback and saved progress.
- `dist/data.js` contains the instructions and inventory.
- `dist/manual/` contains the nine original photos. Keep these private when sharing or hosting the guide.

The model uses illustrative dimensions and colours. Follow the manufacturer's manual and the actual pilot holes for assembly.

Three.js and Inter are distributed with their respective license files in `dist/`.
