# Dungeon tables: build notes

Data: `dungeon_tables.json`, built by `TOOLS/build_dungeon_tables.py` from `ADD-BOOKS-PDF/TEXT/DMG` (DMG pp.169-173 Appendix A, p.216 G and H, pp.217-219 I).
Rebuild and check: `python3 TOOLS/build_dungeon_tables.py ADD-BOOKS-PDF/TEXT PROJECTS/1E-WEBAPPS/DUNGEON_MAPPER/gen/dungeon_tables.json --check`

## Shape of the data
One object keyed by table id. Each table: `title`, `die` (d20 or d%), `page`, `entries[{lo, hi, result, ...}]`, optional `note`, `footnotes`, `width_table`, `after_table`.
- Ids: Appendix A uses the book's labels (`I`, `II`, `III`, `III.A`, `III.B`, `IV`, `V`, `V.A` to `V.J`, `VI`, `VII`, `VII.A`, `VIII`, `VIII.A` to `VIII.C`). 24 tables. `II.beyond` is Table II's second column ("Space beyond door"), a separate d20 roll. Appendix G is `G.traps`; Appendix I is `dress.*` (15 tables); Appendix H is two lists, `H.features` and `H.attributes` (`kind: "list"`, no die).
- d% results: 00 is stored as 100.
- Entry fields (all optional): `goto` (table ids to roll next; `ext:...` = outside this file), `again` (`{table:"I", ft:30}` = roll I again after 30 ft; `immediate:true`), `foot` (key into the table's `footnotes`), `subrolls` (a nested die: `{name, die, entries}`), plus table-specific numbers (`turn {side,deg,curve}`, `chamber`/`room {shape,w,h,sqft}`, `exits`, `coin/qty/per_level`, `dir/levels`, and so on).
- `footnotes[mark] = {note, rule?, subrolls?}`. `note` is a short paraphrase; `rule`/`subrolls` is the structured form. Footnote marks on a table title (V.D "Die*", V.G, V.H, VIII.C) are table level, not on rows.
- Turn degrees are measured from straight ahead: "45 ahead" = 45, "90" = 90, "45 behind (135)" = 135.
- `ext:appendix_c_dungeon_encounter_matrix` and `ext:magic_items_table` are the only references outside the file.

## Monster results (Appendix C is not rebuilt)
Monster outcomes (I 20; V.F 13-14 and 15-17; VIII.A 11-18; VIII.B 16-18; pools and lakes) should call the encounter roller already built:
- `PROJECTS/1E-WEBAPPS/ENCOUNTER_ROLLER/js/dungeonTables.js` (node `require`, exports `DUNGEON_TABLES`): `levelMatrix` (rows by dungeon level, d20 gives monster level I to X), `monsterLevels["I".."X"]` (d100 rows), `subtables`, `levelAdjustment`.
- `PROJECTS/1E-WEBAPPS/ENCOUNTER_ROLLER/js/dungeon.js` (browser, needs the roller's other scripts): `generateDungeonEncounter(dungeonLevel, settings)` runs the whole DMG Appendix C dungeon procedure and returns an encounter object. `rollMonsterLevel(level)` is the matrix step alone.
Treasure "with monster" (V.G) and magic items: the Magic Items table is DMG p.121 and is not in this file. The ENCOUNTER_ROLLER treasure engine (`js/treasure_engine.js`) is the place to look for it.

## Misprints and gaps (ruled)
1. **V.F 18, stairs sub-roll (DMG p.171).** Printed "up 1 level (1-5), up 2 levels (7-8), down 1 (9-14), down 2 (15-19), down 3 (20)". Face 6 is missing. Reading: up 2 levels is 6-8 (the only change that fits both neighbours and covers d20). Stored as 6-8 with `misprint: "printed 7-8"`. TB to confirm.

## Interpretations (literal reading taken; TB to confirm)
1. **Dungeon level multiplier (V.G, p.171).** "per level" is taken as multiplied by the dungeon level the room is on. Stored as `per_level: true`.
2. **V.G "With Monster" (p.171).** "Take two rolls on 'Without Monster' table, add 10% to the total of each roll." Stored on the table as `with_monster {rolls:2, bonus_pct:10}`; the +10% is on each roll's total, quantity (coins, gem count) not value.
3. **V.B 15-20 (p.171).** "Roll again and add result to 9-10 above (if another 15-20 repeat the process, doubling 9-10 above, and so on)." Read as: new size = 2,000 sq ft + the re-rolled size; a second 15-20 uses a 4,000 base, a third 8,000. Stored as `reroll.add_to_sqft: 2000` and a note.
4. **V.C area (p.171).** "Room Area" is read as the floor area in sq ft of the room or chamber just rolled on V (or V.A/V.B). Rows 10-12 and 13-15 give 0 exits for areas up to 1,200 and 1,600 sq ft; a space between 600 and 1,200 sq ft on a 10-12 therefore has 0 exits and relies on the secret door check (once per 10 ft, V.D footnote). Rows 19-20: one exit, a door in a chamber and a passage in a room.
5. **V.D footnote (p.171).** Applies to every exit rolled on V.D (and to I 18 dead ends and V.C 0-exit rooms). The "opposite direction" result 11-20 is taken as the opposite wall.
6. **II.beyond 1-4 (p.170).** "Parallel passage, or 10' x 10' room if door is straight ahead": the 10x10 room applies when the door was rolled "ahead" on II. A parallel passage extends 30 ft each way (footnote **).
7. **II.beyond 9 and 10 (p.170).** "45 degrees ahead/behind" and "behind/ahead": per the footnote, use the direction before the slash unless the map forbids it. Stored as `prefer` and `alt`. Same for V.E 17-20.
8. **Table II footnote (p.170).** "Check again immediately on TABLE I unless door is straight ahead; if another door is not indicated, then ignore the result and check again 30' past the door." Stored as a rule on II; a generator should roll I at once and, if the result is not a door, discard it and check I 30 ft beyond the door.
9. **V.H footnote (p.171).** "Go to V.I on a roll of 1-8, V.J on a 9-20 to determine protection if desired." Stored as an optional d20 sub-roll on V.H; it is only for containers.
10. **VI footnotes (p.172).** The 1/2/3 in 20 "door closes egress for the day" apply to the whole stairs result (marked `foot`); "check only after descending steps if playing solo".
11. **VII 18 (p.172).** "1-10 hit points, or stone falls from ceiling causing 2-20 hit points of damage to each person failing his saving throw versus petrification." Unclear whether the save also covers the door. Stored as door 1d10, stone 2d10, save versus petrification (applied to both).
12. **VII 19 (p.172).** "8. (pit) above" is VII 8 (pit with spikes) and "20. (chute) below" is VII 20; stored as sub-roll faces 1-6 pit (as 8), 7-10 chute (as 20), 11-20 chamber with monster and treasure (V).
13. **VII 1-5 (p.172).** Secret door: locate chance 3 in 20 non-elf, 5 in 20 elf, 18 in 20 by magical device; if located, roll II; "unlocated secret doors go to die 6, 7" (the plain pit). Stored as `if_unlocated.use_faces: [6, 7]`.
14. **VIII.B (p.172).** Enchanted lake footnote: 90% a monster guards it; if no special map is available treat it as "lake, monsters". Stored as `monster_guard_pct: 90` and a rule.
15. **VIII.C 9-15 (p.172).** Characteristic d6 (1 STR, 2 INT, 3 WIS, 4 DEX, 5 CON, 6 CHA); add on 1-3, subtract on 4-6; amount 1-3 points, "checking for each character". Stored as three sub-rolls (the amount is a d3, the book says "from 1-3 points").
16. **VIII.C 16-17 talking pool (p.172).** Alignment bands on a d20: LG 1-6, LE 7-9, CG 10-12, CE 13-17, N 18-20. The text says "from 1-20 points" of damage; stored as `1d20`.
17. **V.I "Gas released by opening container" (p.171).** The book gives no gas table here; VII.A is the nearest. Not linked in the data.
18. **VII.A 10-12 (p.172).** Printed "run back 120' feet" (duplicate unit); stored as 120 ft.
19. **Appendix H attributes (p.216).** "CHANGES - MINDS FROM BODY / TO BODY" is wrapped over two lines; read as one option, "MINDS FROM BODY TO BODY". "DOOR," and "DOOR, SECRET" are two features. No die; the Appendix H worked examples (altar, arch and so on, pp.216-217) are prose and are not encoded.
20. **I general dressing, 70 (p.217).** Printed "pole, broken (5 2/3')" (superscript fraction, which the text layer flattens to "52/3"). Checked against the page image: 5 2/3 ft.
21. **I dressing "Air Currents" and "Air" (p.217).** Both are listed in the book as separate tables ("Air Currents" 01-00 and "Air" 01-00), plus "Odors". They are kept separate (`dress.air_currents`, `dress.air`, `dress.odors`).
22. **Dressing footnotes (p.219).** Food `*` entries (cheese, fish, fish shell, fowl, greens, meat, nuts, tubers/roots): varieties are for the DM to list. Condiments `**` herbs: use Appendix J (p.220).
23. **Start areas (p.169).** Five "starter" maps are drawings, not text, so they are not in the data; a generator has to draw or hard-code them (suggestion below).

## Not a table, left out
Solo play notes (p.173: listen at doors on a d12, 1 = monster; ESP on a d6, 1 = monster; surprise on a 1 in 8 if undetected) are procedure rather than die tables. The wilderness terrain matrix and inhabitation table on p.173 are Appendix B and out of scope.

## Count
43 entries in the JSON: 25 Appendix A (24 tables plus `II.beyond`), `G.traps`, `H.features`, `H.attributes`, 15 `dress.*`.
