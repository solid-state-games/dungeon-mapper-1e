# Dungeon Mapper 1E — JSON Export/Import Format

This document describes the **JSON file formats** accepted by the app and the **exact payload** produced by **Save JSON**.

The implementation lives in `index.html` in the “JSON robustness helpers (import/export/migrations)” and “Import Engine” sections.

## Export payload (current)

When you click **Save JSON**, the app downloads a file named like:

- `<map_name_sanitized>_data.json`

The exported JSON object is:

```json
{
  "app": "Dungeon_Mapper_1e",
  "version": 2,
  "exportedAt": "2026-03-18T12:34:56.789Z",
  "dungeon": { /* Dungeon object (see below) */ },
  "settings": { /* Settings object (see below) */ }
}
```

- **`app`**: constant application identifier (`Dungeon_Mapper_1e`)
- **`version`**: data format version (currently `2`)
- **`exportedAt`**: ISO timestamp (informational only)
- **`dungeon`**: the full map data (levels/layers/elements)
- **`settings`**: current map + UI settings

## Import: accepted top-level shapes

On import, the app accepts **multiple shapes** for compatibility:

### 1) Current wrapper object (recommended)

```json
{ "app": "Dungeon_Mapper_1e", "version": 2, "dungeon": { ... }, "settings": { ... } }
```

### 2) Dungeon-only object

```json
{ "levels": [ ... ], "activeLevelId": 123, "activeLayerId": 456 }
```

### 3) Legacy dungeon shape (single-level era)

```json
{ "layers": [ ... ], "activeLayerId": 456 }
```

If `levels` is missing but `layers` is present, the app wraps it into a single generated level.

### 4) “Array of levels” (informal export)

```json
[
  { "id": 1, "name": "Level 1", "layers": [ ... ] },
  { "id": 2, "name": "Level 2", "layers": [ ... ] }
]
```

If you import an array, it is treated as `{ "levels": <that array> }`.

## Import options (what the buttons do)

After selecting a JSON file, the app opens an import modal. If the imported data *contains multiple levels*, you can choose which levels to include.

### Wipe & replace map

- Replaces the entire in-memory dungeon with the imported dungeon.
- If you selected a subset of levels, the imported dungeon’s `levels` is replaced with your selection.
- If the import wrapper included `settings`, settings are applied too (theme/UI theme/font/map size/name).

### Add as new level(s)

- Each selected incoming level becomes a **new level appended** to the current dungeon.
- New level and layer IDs are regenerated to avoid collisions.
- Names are suffixed with ` (Import)`.

### Merge into current level

- Takes the selected incoming levels and extracts their `layers` (or treats legacy shapes as layers).
- Each incoming layer is normalized then appended as a new layer on the **current active level**.
- New layer IDs are regenerated; names are suffixed with ` (Import)`.

## Dungeon object (normalized)

The app normalizes incoming data for safety and backward compatibility. The normalized dungeon shape is:

```json
{
  "levels": [
    {
      "id": 1710000000000,
      "name": "Level 1",
      "layers": [
        {
          "id": 1710000000001,
          "name": "Layer 1",
          "visible": true,
          "elements": [ /* Element objects */ ]
        }
      ]
    }
  ],
  "activeLevelId": 1710000000000,
  "activeLayerId": 1710000000001
}
```

### Notes on normalization

- Missing/invalid `levels` becomes an empty array, then the app creates a default level/layer if needed.
- If `activeLevelId` doesn’t match any level, it is set to the first level.
- If `activeLayerId` doesn’t match any layer on the active level, it is set to that level’s first layer.
- `id` fields are expected to be numeric; invalid/missing IDs are replaced with generated numeric IDs.
- `visible` defaults to `true`.
- Layer `elements` defaults to an empty array.

## Settings object (exported)

The exported `settings` object currently includes:

```json
{
  "mapName": "Dungeon Level 1",
  "theme": "bw",
  "mapWidthFt": 425,
  "mapHeightFt": 550,
  "font": "'Courier Prime', monospace",
  "uiTheme": "standard"
}
```

### Settings normalization rules (import)

- `mapName`, `theme`, `uiTheme`, `font` are treated as strings; empty/invalid values fall back to app defaults.
- `mapWidthFt` and `mapHeightFt` are clamped to \(10 \ldots 50{,}000\).
- Unknown `theme` values fall back to the default theme.

## Elements (per-layer) and their fields

Each layer’s `elements` is an array of objects. Every element has:

- **`type`**: string discriminator (see list below)

Depending on `type`, additional fields exist.

### Coordinate system & snapping

- The app stores element coordinates in **world-space pixels** (not feet).
- Most input is snapped to the **sub-grid**; imported JSON can contain any numeric values, but the UI will behave best with snapped data.

### Element types

#### Rectangular fills

##### `rect` (room/corridor rectangle)

```json
{ "type": "rect", "x": 100, "y": 200, "w": 160, "h": 120 }
```

##### `stairs_up` / `stairs_down`

```json
{ "type": "stairs_up", "x": 100, "y": 200, "w": 80, "h": 40, "linkId": "abc123..." }
```

- `linkId` is used to keep paired stairs synced across adjacent levels.

#### Point/cell symbols

##### `door`

```json
{ "type": "door", "x": 150, "y": 250, "dir": "h" }
```

- `dir` is `"h"` (horizontal) or `"v"` (vertical).
- `rotation` (optional, radians, default 0): turns the door about its centre; Tidy sets it (with `dir: "h"`) on a door mid-way along a diagonal passage, bar across the passage.

##### `secret_door` / `concealed_door`

```json
{ "type": "secret_door", "x": 150, "y": 250 }
{ "type": "concealed_door", "x": 150, "y": 250 }
```

##### `trap_door` / `secret_trap`

```json
{ "type": "trap_door", "x": 150, "y": 250 }
{ "type": "secret_trap", "x": 150, "y": 250 }
{ "type": "trap_door", "x": 150, "y": 250, "rotation": 0.7854 }
```

`rotation` is optional, in radians, default 0: it turns the trap's box about its centre (45 degrees = 0.7854 on a diagonal passage).

#### Text labels

##### `text`

```json
{ "type": "text", "x": 200, "y": 180, "text": "12", "style": "number" }
```

- `style` values used by the UI: `label`, `title`, `room`, `number`, `note`

#### Vector/path elements (point arrays)

Vector elements use:

- **`points`**: array of `{ "x": number, "y": number }`

##### `poly` (irregular cavern room)

```json
{
  "type": "poly",
  "points": [{ "x": 100, "y": 100 }, { "x": 200, "y": 120 }, { "x": 160, "y": 220 }]
}
```

- `cave` (optional, v1.7.7): `{ "x", "y", "w", "h", "seed" }`, the box and seed a generated cave room came from. Present only while the points are the untouched generated outline; the app removes it after a point-edit. Older versions ignore it.

##### `water_body`

```json
{
  "type": "water_body",
  "points": [{ "x": 100, "y": 100 }, { "x": 200, "y": 120 }, { "x": 160, "y": 220 }]
}
```

##### `corridor`

```json
{
  "type": "corridor",
  "points": [{ "x": 100, "y": 100 }, { "x": 200, "y": 100 }, { "x": 200, "y": 200 }],
  "w": 50,
  "wDiag": 40
}
```

- `w`: straight segment width (pixels)
- `wDiag`: diagonal segment width (pixels)
- `style` (optional, v1.7.7): `"cave"` draws a rough, seeded cave tunnel. Absent means dressed (mitred). Older versions ignore it and draw the corridor straight.
- `seed` (optional, v1.7.7): integer seed for the cave outline (needed when `style` is `"cave"`).

##### `stream`

```json
{
  "type": "stream",
  "points": [{ "x": 100, "y": 100 }, { "x": 200, "y": 140 }],
  "w": 20
}
```

- `w`: stroke width (pixels)

## Practical examples

### Minimal valid dungeon-only import (no wrapper)

```json
{
  "levels": [
    {
      "name": "Level 1",
      "layers": [
        {
          "name": "Layer 1",
          "visible": true,
          "elements": [
            { "type": "rect", "x": 100, "y": 100, "w": 200, "h": 150 },
            { "type": "door", "x": 200, "y": 100, "dir": "h" },
            { "type": "text", "x": 200, "y": 175, "text": "1", "style": "number" }
          ]
        }
      ]
    }
  ]
}
```

### Legacy import (layers only)

```json
{
  "layers": [
    {
      "id": 1,
      "name": "Layer 1",
      "visible": true,
      "elements": [{ "type": "rect", "x": 50, "y": 50, "w": 100, "h": 80 }]
    }
  ],
  "activeLayerId": 1
}
```

## Limits & error handling

- The file picker only accepts `.json`.
- Import rejects files larger than **25 MB**.
- Invalid/corrupt JSON shows an “IMPORT FAILED” alert and does not change the current map.

## Tidy fields and rules (v1.8.0)

The **Tidy** button (hotkey `G`) adds no required fields; old maps load unchanged. It marks what it makes so it can remove it on the next run:

- `contour` with `"door_wall": true` (and `"mode": "straight"`, `"w": 4`): a wall line either side of a door's 10 ft leaf in an opening wider than 10 ft. Tidy deletes every `door_wall` contour and redraws them.
- `text` with `"width_label": true` (and `"style": "note"`): a width note such as `20'`, once per run on corridors not 10 ft wide (longest leg 20 ft or more). Tidy deletes every `width_label` text and redraws them.
- Tidy also edits in place: `x`/`y`/`dir`/`rotation` of doors, secret/concealed doors and traps, and the end points of `corridor` elements (a stub point or a run-on).

These two fields are what the LAIRED exporter (`to_mapper.py`) writes too, so exported and tidied maps agree. Flags are not saved.

### Tidy flags added in v1.9.0 (flags only, nothing moves; ported from `dungeon_map.py validate()` in 1E-LAIRED)

Faults are red, listed first. Warnings are amber, listed after (the list shows 8, then "and N more"; every warning is still ringed on the map).

- **door wall** (exempts the `rock` fault): a passage alongside a room or cave with a `door` or `concealed_door` in their shared wall counts as joined, along that wall only (its whole contact run plus 10 ft past each end). DMG p.170 Table II, DMG p.95. (The Mapper has no one-way door.)
- **spacing** (warning): Table I is checked every 30 ft along a passage (DMG p.170). Two events under 30 ft apart along passage centre lines warn. Events: a side passage or crossing, a turn, a chamber entrance, a stair, a trap door. A door is not an event.
- **blobs** (warning): passages 20 ft or wider, joined, holding over 1,250 sq ft in a 40 x 40 ft window (a lone 20 ft T is exactly 1,200 and passes), or two wide passages overlapping more than 30 ft both ways.
- **grid** (fault, unchanged): checked on `rect` rooms only. The Python also checks the box of an oval, diamond or n-gon room; Tidy does not.

Interpretations, for TB to confirm:
- The exporter's stubs: a stair the exporter grew to 15 x 10 ft (half a cell back onto its entry floor) is read as the 10 x 10 cell for spacing; a stub run on past a room's wall is dropped so the passage ends at the wall, as in the Python.
- Where two centre lines overlap within 5 ft the Python merges them into one event and shows whichever point its set order gives; Tidy shows the lower-left one. Counts match; a coordinate in a message can differ by a few feet.
- Only `trap_door` counts as a trap event (not `secret_trap`), as the Python counts `trap_door` and `chute`.
- Parity: `test/tidy.test.js` runs the Python validator live on orc-1 level 1 and 2 and requires the same spacing and blob counts (6 and 0; 25 and 1 at the time of writing).


- Door fault (fixed in v1.9.0): a door is faulted only if it has no wall as drawn and none on the plan (the exporter's run-on into a shaped room taken off). A passage run on into a hexagon hid the wall a secret door sits in; orc l1 now shows 0 faults. The Tidy panel moved to bottom left so the Layers panel no longer covers it.
