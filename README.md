# Dungeon Mapper 1E — App Guide

This project is a single-file browser app (`index.html`) for drawing old-school dungeon maps on a snapped grid (10 ft major grid, 5 ft sub-grid).

## Quick start

- Open `index.html` in a modern browser.
- Draw on the canvas.
- Your map and settings auto-save locally in the browser (see [Autosave & storage](#autosave--storage)).

## Core concepts

- **Dungeon → Levels → Layers → Elements**
  - **Levels**: separate dungeon floors (vertical stack).
  - **Layers**: stacking order within a level (top-to-bottom); can be toggled visible/hidden.
  - **Elements**: rooms, corridors, symbols, text, etc. stored inside a layer.
- **Units**
  - Map settings are in **feet**.
  - Internally, drawing coordinates are **pixels on the canvas world**, snapped to the sub-grid.

## Navigation

- **Pan**: hold **Space** (temporary pan), or select the **Pan** tool.
- **Zoom**:
  - Zoom in/out: buttons in bottom-right.
  - Fit to screen / actual size: buttons in bottom-right.

## Levels & layers panel (right side)

- Switch tabs: **LAYERS** / **LEVELS**
- **Reorder**: drag and drop list items.
- **Rename** (layers only): click the pencil, edit, then apply.
- **Visibility** (layers only): click the eye icon.
- **New / Duplicate / Delete**:
  - Works on the currently selected tab (level vs layer).
  - Notes:
    - You cannot delete the only level or only layer.
    - When creating a new level, any `stairs_down` on the current level auto-creates matching `stairs_up` on the new level’s first layer.

## Tools (left toolbar)

### Transform / utility

- **Pan** (`P`): camera movement (also Space-hold shortcut).
- **Move / Transform** (`V`):
  - Drag to move selected element.
  - Resize rectangular elements via corner handles.
  - Rotate using the rotation handle (above the element).
  - For vector elements (poly/corridor/stream/water):
    - Double-click toggles **point-edit mode**.
    - **Shift + click** on a segment adds a point.
    - **Shift + click** on a point removes it (if enough points remain).
- **Eraser** (`E`): deletes elements.
- **Undo / Redo**: `Ctrl+Z` / `Ctrl+Y`
- **Tidy** (`G`, broom button, bottom of the left toolbar): runs the book exporter's tidy rules on the **current level** as **one undo step**. It never touches a level you are not on.
  - *Fixes:* doors, secret doors and concealed doors snap to the wall they close, centred on the opening, bar across the way through (a secret door with no shared wall may sit in up to 20 ft of rock between two features); doors in an opening wider than 10 ft get a `door_wall` wall line either side of the 10 ft leaf; traps (and doors mid-way along a diagonal passage) are centred on the passage and turned 45 degrees on a diagonal; a diagonal corridor end that meets another floor gets a short square stub into the wall, and an end that meets a polygon room runs on half its width; a width label (`20'` etc.) goes once per run on corridors that are not 10 ft wide. Tidy replaces its own earlier wall lines and labels, so it can be run again and again.
  - *Flags only (red outline and a list in the panel, click a line to centre on it; nothing is moved):* features that do not join with under 10 ft of rock between them; a room cutting into the side of a passage; a door with no wall; rooms off the 10 ft grid. Flags clear on your next edit, undo or redo; press Tidy again to refresh.

### Rooms & terrain

- **Room / Corridor Rectangle** (`R`): click-drag to draw a rectangle.
- **Corridor Path** (`L`):
  - Click to place points; click near the start point to finish, or use the **Finish Corridor** button.
  - Has **STRAIGHT width** and **DIAGONAL width** settings.
  - Corridor segments always snap to 8 directions (45 degrees); there is no diagonal switch. DIAG width defaults to STR / sqrt 2 (7.07 ft for 10 ft) and is editable.
- **Cavern (Polygon)** (`Y`): click points to create an irregular room; finish as above.
- **Stream (Path)** (`W`):
  - Click points to define a wavy path; width set in feet.
- **Body of Water (Polygon)** (`B`): polygonal filled water area.

### Stairs & features

- **Stairs Up** (`U`) and **Stairs Down** (`D`):
  - Draw as a rectangle.
  - Automatically links to adjacent levels by creating the opposite stairs on the neighboring level’s first layer.
  - Linked stairs keep their `linkId` and stay synchronized when moved/resized.
- **Door** (`O`): standard door. Orientation is auto-chosen (`h`/`v`) based on click position within the grid cell.
- **Secret Door** (`S`): draws “S”.
- **Concealed Door** (`C`): draws “C”.
- **Trap Door** (`X`): boxed cross.
- **Secret Trap**: boxed “s”.
- **Text** (`T`):
  - Type text in the panel, then click to place.
  - Styles: `label`, `title`, `room`, `number`, `note`.
  - Double-click a text element while in **Move** tool to edit it.

## Settings (top-right gear)

### Map settings

- **Map name**
- **Cartography theme**: `bw`, `blue`, `modern`, `sketched`
- **Virtual width/height (ft)**
- **Global font family**
- **Wipe entire map**: resets to a fresh level/layer

### App UI

- Changes the UI panel theme: `standard`, `earth`, `terminal`

## Export

### PNG export (Export Studio)

- Click the **camera** icon (top-right).
- Choose export options (scale, margins, legend/title options if present).
- Download PNG.
- The app blocks extremely large exports (by pixel count) and will prompt you to reduce scale or map size.

### JSON save/load

- **Save JSON**: click the download icon (top-right) to export a `.json` file containing:
  - dungeon structure (levels/layers/elements)
  - map/app settings
- **Load JSON**: click the upload icon and pick a `.json` file.
  - If the file contains multiple levels, you can select which levels to import.
  - Choose one of the import modes:
    - **Wipe & replace map**
    - **Add as new level(s)**
    - **Merge into current level** (adds imported layers into the active level)

For the exact JSON format, see `JSON_EXPORT_IMPORT.md`.

## Autosave & storage

The app keeps an undo/redo history and also persists state to browser storage:

- **Map data**: `localStorage['1eMapper_Data']` (normalized dungeon data)
- **Settings**: `localStorage['1eMapper_Settings']`

If you clear your site data / localStorage, the autosaved map will be removed.


## Changelog

- v1.7.6: polygon and water-body points are wound clockwise on load and on every history push, so an anticlockwise poly no longer cancels overlapping floor into solid rock.
- v1.7.6: corridors always snap to 8 directions (diagonal switch removed) and draw as one mitred outline so walls meet at bends; DIAG width defaults to STR / sqrt 2.
- v1.7.7: Cave style for corridors (STYLE on the corridor tool, or in the move panel, with Reshape) and a random Cave room shape on the Room tool. Seeded, so a map reloads with the same shapes; Reshape rerolls.
- v1.8.0: Tidy button (`G`): snaps doors, traps and diagonal ends to the book rules and flags rock, side-cut, wall-less door and off-grid faults. See `DM_JSON_EXPORT_IMPORT.md` (Tidy fields) and `test/tidy.test.js`.
- v1.9.0: Tidy flags door-wall exemption for the rock fault, and amber warnings for Table I spacing (events under 30 ft apart) and wide-passage blobs, ported from the LAIRED validator. Flags only. See `DM_JSON_EXPORT_IMPORT.md` and `test/tidy.test.js` (checks parity with the Python live).

## Tidy: interpretations and limits (for TB)

- Ported (px, 2 px per ft) from `1E-LAIRED/TOOLS/mapgen`: `door_spot`, `_gap_spot`, `door_wall`, `trap_spot`, `mid_diagonal_door`, `diag_ends`, `into_shapes`, width labels (`convert`), and `_rock` with `_ends_only` (rock between features, room cutting a passage's side), plus the door-with-no-wall check. Rooms off the 10 ft grid is new here (rect rooms only; polygon rooms are free-form).
- Left in Python: `_joins` (end short of a feature, floating passage), unreachable-area check, overlap and drive-through errors, stairs link warnings, `into_caves` (caves are polygons here, so `into_shapes` covers them), the 5 ft sub-grid warnings. The rules the pipeline developer is adding (door in a shared wall counts as a join, 30 ft Table I spacing, wide-passage blobs) were not in dungeon_map.py when read (13:49, 2026-12-07).
- Flag rules live in the `FLAGS` list in the `// <TIDY>` block of `index.html`: add one small function that takes the map context and returns flags.
- The exporter's stubs and run-ons are in the JSON, so a pair is flagged only if it fails both as drawn and with those stubs taken off. The secret-door exemption allows 10 ft extra because the rolled point is gone once the door is snapped.
- Floors for every check use the corridor's straight `w` on diagonals too (as dungeon_map.py does), not the narrower `wDiag` that is drawn.
- Diamond, oval and n-gon rooms and polygons count as shaped rooms; a polygon with `tunnel: true` counts as a passage floor but has no centre line, so it takes no traps and no end fixes.
