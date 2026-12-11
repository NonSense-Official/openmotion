# GEMINI PROMPT — MOTIONCRAFT PHASE 9: MODULE SPLIT (STRUCTURAL REFACTOR, ZERO BEHAVIOR CHANGE)

You are the executor. Run this prompt in ONE run to completion, without asking questions and without waiting for confirmation midway. If one step is blocked, stop at that step, write the failure as it is in the report, and do not invent a way out. An honest report about a failure is worth more than a false success report. Every claim in your report must be verifiable from raw artifacts you produce yourself in this run: files, logs, diffs, screenshots. A claim without an artifact is considered not to have happened.

This phase differs from all previous phases. Phases 1 through 8 built features. Phase 9 builds NO features at all. Phase 9 only splits existing code into small modules with clear responsibilities, without changing program behavior in the slightest. Your enemy in this phase is not technical difficulty, but the temptation to also fix things, also clean up logic, also rename things you think are poorly named. All of that is PROHIBITED. Moved code must arrive at its new home in exactly the same state. The only changes allowed on moved lines are import path adjustments and visibility adjustments genuinely forced by the module split, and every such change must be recorded in the move map.

The primary evidence for this phase is the DIFF. At the end of the phase you must produce one complete diff file showing the entire refactor, from the before state to the after state, so a human can read that diff and confirm personally that only code movement happened. Without that diff, this phase automatically FAILS, however tidy the final result.

---

## SECTION 1 — PROJECT CONTEXT

MotionCraft is a long-term open source project: a rewrite of desktop MotionCraft as a native application, built from deob2 (the deobfuscated web version of MotionCraft) as the behavior reference. This project will be read, used, and developed by the community. Code is therefore judged like a human pull request in a real open source project: small files with one clear responsibility, names understandable without explanation, no unnecessary comments, no hardcoded data, and a structure that lets a new contributor find something within seconds.

Project state when this prompt was written: Phases 1 through 8 have all PASSED. The foundation, desktop shell, effect catalog, XML projects with identical roundtrip, timeline and viewer and playback, inspector and effect library and effect parameters, timeline editing with undo redo, then layers and the asset browser, are all done and verified through headless routes and screenshots. What is not in order is the shape of the code. All desktop code currently consists of only 7 files in desktop/src/, and its largest files have passed 1000 lines: ui.rs holds all interface panels at once, core.rs holds the data model, XML parser, keyframe evaluation, and editing operations at once. This happened because earlier phases limited which files could be touched, so all work piled into the same files. That is acceptable during feature construction, but cannot be left as the final shape of an open source project.

As a directional comparison: similar projects that serve as community benchmarks keep their code in hundreds to thousands of small files, one file one job. MotionCraft does not need to go to that extreme, but 7 files for an application this size is clearly the wrong shape. Phase 9 fixes it now, before Phase 10 onward adds more features on top of a wrongly shaped foundation. The refactor is done while program behavior can still be proven identical with the existing regression suite; delaying the refactor only makes the proof more expensive.

One thing to hold from start to finish: this project is ONE Rust package with ONE Cargo.toml. There is no workspace. There is no crates folder. There is no split into separate crates. The module split happens inside the same binary crate, through module files in desktop/src/ and module subfolders where needed. Any proposal that changes the package structure is rejected before it is written.

## SECTION 2 — SOURCES AND LOCKED RULES

Project sources of truth, unchanged by this phase:

1. SPEC Desktop Layout MotionCraft v3. This phase implements no new SPEC article; the SPEC is only context for why certain panels and functions exist.
2. GEMINI.md in the desktop/ folder. It contains the 7 permanent project rules. Read it before starting, obey it during the run, do not change it.
3. MOTIONCRAFT-REPORT.md in the desktop/ folder. Reports from previous phases are there. The Phase 9 report is added to the same file in the format in Section 10.
4. The desktop/src/ code as it is at the start of this run. That is the only refactor material. Behavior verified in Phases 1 through 8 is the behavior that must be preserved exactly.
5. deob2 in the project folder. Absolutely read-only. This phase basically does not need deob2 at all, because there are no new behavior questions. If midway through the refactor you feel the need to open deob2 to decide something, that is a sign you are changing behavior, and that is prohibited. Stop and record it in the report as this phase's version of REFERENCE NOT FOUND: a behavior decision arising in the middle of a structural refactor.

Project code rules in full force in this phase:

- Data always comes from source files. No new hardcoded lists. The refactor must not create any new list constants; existing constants move as they are.
- Comments: ZERO. Zero by default, and this phase grants no new exceptions. The existing comment line count is zero; the final result must also be zero. Adding module header comments, section separator comments, doc comments, or explanatory comments while splitting files is prohibited. Module names and item names must be clear enough without comments.
- Clear names without explanation. New module names are chosen from vocabulary already used by the code and the SPEC: panel names, model concept names, operation names. Generic names that say nothing are prohibited.
- Small files, one job per file. Size guidance: split files should preferably be under 600 lines; a file still above that must be explained in the report as to why it cannot be split further without changing behavior.
- Leftover catch-all files are prohibited. Names such as utils.rs, helpers.rs, common.rs, misc.rs are PROHIBITED as places to dump functions with no clear home. Every function has a home based on its responsibility. If a function is genuinely used across modules and owned by no single responsibility, record the case explicitly in the move map and name the module after its actual contents.
- No new dependencies. Cargo.toml does not change unless proven absolutely necessary, and if it changes the reason is written in the report in capital letters in the changes-outside-movement section. The baseline expectation: Cargo.toml is identical before and after.
- Clean build: 0 warnings, 0 errors, with the same build command as previous phases, full output into build.log.

## SECTION 3 — EXACT SCOPE

What MAY be touched:

- All .rs files inside desktop/src/, including creating new .rs files and new subfolders inside desktop/src/ for module grouping.
- desktop/evidence/ for this phase's artifacts.
- MOTIONCRAFT-REPORT.md, only appended at the end, without changing existing content.

What must NOT be touched:

- desktop/preset/ in any form. The SHA-256 hashes of both presets are this phase's integrity gate.
- GEMINI.md.
- The SPEC file and other project files outside the may-touch list.
- deob2 (absolutely read-only, and this phase does not need to read it).
- CLI behavior: route names, argument formats, output formats, and output contents of all existing headless routes. Byte for byte they must be the same.
- GUI behavior: layout, labels, panel order, initial state, and interactions verified in Phases 1 through 8.
- Data model: struct names, field names, field types, field order, and their XML representation. The muted field added in Phase 8 and all previous fields move as they are.
- Operation semantics: all pure functions in core and all editing, undo redo, evaluation, and parsing behavior preserve exactly the same inputs and outputs.

If you find something you think is a bug while reading code for the refactor, do NOT fix it. Record it in the report in the OUT-OF-SCOPE FINDINGS section, one line per finding, without changing the code. Fixing a bug in this phase poisons the diff and destroys the zero-behavior-change proof.

## SECTION 4 — WORK A: INVENTORY AND GOLDEN (BEFORE TOUCHING CODE)

The first step is not splitting. The first step is proving you know exactly what exists and locking the before state as the comparison. This order must not be reversed: a golden taken after code is touched is worth nothing.

A1. File inventory. Write in the report: the list of all files in desktop/src/ at the start of the run, the line count per file, and for each file its responsibility map based on actual contents: which function blocks and struct blocks live in that file, grouped by job. This map is the basis for the target module map in Work B. The inventory is written from reading the files, not from memory of previous phases.

A2. Before copy. Copy the entire desktop/src/ folder to desktop/evidence/src-before/ before a single line is changed. This copy is the raw material for the diff in Work D and the safety net if the refactor must be cancelled. Verify the copy is complete: the file count is the same, and per-file hashes match the originals; record the result in the report.

A3. Headless golden. Run ALL existing headless routes through Phase 8, with the same inputs used in previous phase reports, and save every raw output to desktop/evidence/golden-before/. Routes that must be in the golden: --report, --load, --roundtrip, --eval, --effects, --set-param, --edit, --layers, --layer-ops, --media. For routes that produce XML files, save the resulting files too. For routes that print to stdout, save stdout as it is to a text file per route. Golden file names state the route name. No route may be skipped for any reason; a route that fails in the before state is precisely the most important to record as it is, because the after state must fail in exactly the same way.

A4. GUI golden. Take screenshots of the same GUI states as previous phase evidence, at minimum: default shell, timeline filled from a sample preset, inspector with one layer selected, asset browser. Save them to desktop/evidence/golden-before/ with clear names. These screenshots are the visual comparison in Work E.

A5. Preset hashes. Compute the SHA-256 of preset/Sample.xml and preset/TestVideo.xml, record them in the report. Reference values from the previous phase: Sample 09e3d439478393ca4d5a1a7d26af8877ae36c1f83fc44bb6e756c5c7ea25867b, TestVideo 717598f6d6d3eac0d2de762de672a0d6ccb400c8f0d53c3b94042a24e5b5ce75. If the hashes at the start of this run differ from those references, stop and report; do not refactor on top of changed presets.

## SECTION 5 — WORK B: TARGET MODULE MAP

Based on the Work A inventory, compose the target module map and write that map in the report BEFORE starting to split, so a human can judge the plan before the result. The map states: each new module, its responsibility in one sentence, the contents moving there (struct and function blocks from the inventory), and the old module each item came from. A map written after the refactor is finished is not accepted.

Expected grouping direction, adjusted to the actual contents you find in the inventory:

- The core data model (Project, Scene, Layer, EffectInstance, Keyframe structs, and their supporting enums) becomes its own model module, separate from the logic that operates on it.
- Project XML parsing and serialization becomes its own xml module: what reads and writes the file format does not live in the same house as the model or editing operations.
- Keyframe evaluation and easing interpolation becomes its own evaluation module.
- Pure operations on scenes and layers (split, trim, extend, keyframe add remove, bookmark, align, and Phase 8 layer operations: duplicate, copy paste, style, group, parenting, mute) become an operations module, which may be split further by operation group if size demands.
- The catalog (effects, shapes, fonts) remains its own catalog module; split it only if the inventory shows a foreign responsibility riding inside it.
- The interface is split per panel or per cohesive panel group: shell and dock, timeline, viewer, inspector, effect library, asset browser, project and audio tabs, layer list and scene tree. One file per panel. Shared interface state code (selection, undo redo snapshots, cross-panel synchronization) becomes its own UI state module, not scattered and not piled into the largest panel file.
- main.rs becomes thin: only the entry point, module declarations, and CLI routing. Headless route logic bodies move to their own cli module per route group if size demands, with exactly the same output format.
- The crate root arranges modules with explicit mod declarations. If grouping uses subfolders, use mod.rs files or the folder-named module pattern per the Rust edition convention the project uses, consistently one pattern only.

Splitting rules:

- Move first, do not rewrite. A new module's contents are copies of existing lines. Rewriting a function in your own words, even with the same intent, is a disguised behavior change and is prohibited.
- The only edits allowed on moved lines: use and import paths, visibility prefixes (pub, pub(crate)) as far as the new module structure forces, and call path qualification (for example name::function) at call sites. Every such edit type is recorded as a pattern in the move map, not claimed not to exist.
- Struct field order, enum variant order, item order within a file as far as reasonable, and declaration order are preserved. Reordering for tidiness is an unnecessary change that dirties the diff.
- No merging functions, no splitting functions, no renaming functions or local variables during the move. A name you think is bad is recorded in the report as a finding, not changed.
- Cross-module cycles are resolved by moving the data owner to the right place per the inventory, not by a public-visibility shortcut for everything. pub(crate) is the main tool; full pub only if the before state was already that way or the binary entry point demands it, and the reason is recorded.

### Direction details per code area

So your target module map does not stop at a list of names, here are direction details for three large areas. These details are direction, not a mold: if the inventory shows the actual contents differ, the inventory wins, and deviation from these details is written with its reason in the report.

Model and format area. In the old core, the data model, XML parser, XML serializer, and evaluation live mixed together. Separate them by dependency direction: the model depends on no one; xml depends on the model; evaluation depends on the model; operations depend on the model and evaluation. This dependency direction determines a function's home when a function feels like it could live in two places: the function lives in the lowest module that can still understand it without reaching upward. A parsing helper used only by the parser lives in the xml module even if its shape is general; raising it to a shared module just because it looks general is the beginning of a leftover catch-all file. XML attributes, element names, and any format strings in the code are format data: move them exactly, do not replace them with new constants in another format, do not merge them, do not split them.

Catalog area. The catalog loads three data families (effects, shapes, fonts) from source files. If all three currently live in one file with similar loading patterns, the temptation to abstract them into one generic loader will appear. Resist that temptation: a new abstraction is new logic, and new logic is out of scope. Split the catalog per data family only if file size demands it, with each loading pattern moving as it is, pattern repetition and all. Honest repetition is better than an abstraction that silently changes behavior.

Interface area. ui.rs is the largest and most connected file, because all panels share state: current selection, the open project, undo redo snapshots, and cross-panel synchronization. Split panels one by one, and treat shared state as a first-class citizen: that state gets its own module first, before the first panel moves, so panels borrow from one clear home instead of importing each other. Panels must not import other panels; panels only talk to shared state and to the model and operations. If the before state shows panels genuinely calling each other directly, record that pattern in the move map and resolve it through shared state by pure movement, not by redesigning the data flow. Draw functions and interaction logic functions mixed in one panel file move together with their panel; separating drawing from logic inside a panel is a second-round refactor and not this phase's business.

Entry point area. main.rs currently holds CLI routing plus several route bodies. The target end state: main.rs only declares modules, reads arguments, and hands work to the cli module; each headless route group lives in its own cli module with functions whose bodies move as they are from the original route bodies. Help strings, error messages, and route output formats are the program's public surface: all of it is data that moves exactly, including its spaces and newlines.

## SECTION 6 — WORK C: STAGED SPLIT EXECUTION

Split in small stages that can each be verified. Expected stage order: first model and xml and evaluation from the old core, then operations, then the catalog if needed, then ui panels one by one from the most independent to the most connected, last the thinning of main and the cli module. You may adjust the order based on the inventory, but the adjustment is written in the report with its reason.

At each stage:

1. Move only that stage's contents. Do not mix two stages in one movement.
2. Build. Must be 0 warnings 0 errors before continuing. Warnings arising from the refactor (unused imports, dead items) are resolved in that same stage by removing move leftovers, not with warning-suppression attributes.
3. Run the quick regression subset relevant to that stage (at minimum --report and --roundtrip for core stages, and the related panel route for ui stages if it has a headless route). Compare against the before golden byte by byte. A byte difference at any stage means stop, find its cause from that stage's diff, and fix the movement, not the result.
4. Record that stage in the report work notes: modules created, lines moved (count), and its build and quick regression results.

Stop rule: the same build error appearing 3 times in a row without progress means that stage is cancelled, the state is returned to the clean end of the previous stage (the before copy and stage notes help you), and the failure is written as it is. Patching behavior to get the build through is strictly prohibited: if a function cannot move without changing how it is called from many places, that is information about the structure, and the solution is path and visibility adjustment, not writing a new wrapper function that changes the flow. A new wrapper function may only be created if it purely forwards the call with no logic, and its creation is recorded in the move map.

Throughout Work C, the preset folder is not touched, files outside the may-touch list are not touched, and no feature is added, removed, or renamed on the CLI or GUI surface.

### Known refactor traps, avoid them from the start

First trap: orphan rules and trait ownership. Moving trait implementations or helper functions between modules in a binary crate rarely causes ownership problems, but moving a definition into a submodule can change the path other code uses and invite excessive fixing. The remedy is always the smallest one: adjust the path at the use site, do not move the definition a second time to avoid one use line.

Second trap: bloated visibility. The fastest way to get a module split through the build is marking everything pub. That ruins the final result: a module structure with all doors wide open is as unreadable as a monolith. At each stage, check the list of items you made pub or pub(crate) because of the move; that list goes into the stage notes. An item that was private inside the old file before the move and is not used by other modules must stay private in its new home. What is used across modules needs only pub(crate). What is genuinely pub is only what was already pub before the refactor or what the entry point uses.

Third trap: dead items and leftover imports. After a move, the old file often leaves unused use statements and functions no longer called from anywhere because their copy lives in the new place. The final state must not keep two copies of the same function. Before a stage is declared finished, prove there is no duplication: every function and struct from the inventory has exactly one home in the final structure, and the move map shows that home. A function that turns out to have already been dead before the refactor (called by no one in the before state) is NOT deleted in this phase; it moves with its file and its deadness is recorded as a finding. Deleting dead code is a change that must have its own phase.

Fourth trap: the temptation to tidy up. Sorting use statements alphabetically, regrouping items, aligning format to personal taste, all dirty the diff and buy nothing. One narrow exception: adjustments made by the project's official formatting tool IF the project already used it before this phase and the before state was already clean against it. If the before state is not clean against the formatter, do not run the formatter at all in this phase; the format difference is recorded as a finding.

Fifth trap: splitting too finely. A ten-line file that only forwards to another file is not modularity, it is a maze. A new module must have contents worthy of being called one job. If your split creates a file under roughly 40 lines that is not a pure module declaration file, question it again in the stage notes: merge it into its nearest same-responsibility neighbor, and write that decision. The balance sought: far more than 7 files, each file's responsibility summarizable in one sentence without a vague "and".

### Stage cancellation rules

Cancellation is not a shameful failure; clean cancellation is part of the method. Legitimate cancellation conditions: the build is not green after three movement-fix attempts, or quick regression shows a byte difference that cannot be explained from that stage's diff. How to cancel: restore the files touched by that stage from the before copy and from the previous stage's final result, rebuild until green, quick-test until identical, then write the cancellation in the work notes with its technical cause. After cancellation, the same stage may be retried with a smaller cut. What is prohibited is continuing to the next stage on top of a stage that is not yet green, for any reason. Stage debt never pays itself off; it only spreads.

## SECTION 7 — WORK D: REQUIRED DIFF

This is the phase's primary evidence. Do it after Work C is finished and before Work E, from the material you locked in Work A.

D1. Produce the complete diff between desktop/evidence/src-before/ and desktop/src/ in unified diff format, one file: desktop/evidence/phase9.diff. If the project turns out to be inside a git repo with the before state recorded cleanly, the diff may be produced from git, but the before copy remains the cross-reference and the final result is still the same one diff file. The diff must cover all changed, created, and deleted files, without exception and without truncation.

D2. Produce diff statistics: the number of changed, created, and deleted files; the total number of lines added and removed; and the line count per source file and per destination file. Write these statistics in the report and also save them as desktop/evidence/phase9-stat.txt.

D3. Produce the move map: desktop/evidence/move-map.md. It contains the movement table: for each new module, the origin of each content block (old file and item range), and the list of forced edit patterns (imports, visibility, path qualification) with one real example of each. The move map is where you honestly state every line that did NOT move as it was. A general claim such as "almost everything is the same" is not accepted; what is accepted is a concrete list of edit patterns that can be cross-checked against the diff.

D4. Diff honesty test: from the diff itself, a human must be able to reconstruct this phase's story: the same code, a new home. If the diff shows changes to string literals, numbers, field order, item names, or function bodies outside the edit patterns recorded in the move map, that is a failure finding. Find them all yourself before writing the report, classify them one by one: a recorded forced edit, or a behavior change that must be cancelled. A behavior change found at this stage is cancelled by returning its lines to the before form, then build and quick regression are repeated, then the diff is regenerated from the final state. The attached diff is the final state's diff, not a trial diff.

## SECTION 8 — WORK E: ZERO-BEHAVIOR-CHANGE VERIFICATION

After the final diff is clean, prove behavior is identical comprehensively:

E1. Full regression. Run all the same headless routes as the golden: --report, --load, --roundtrip, --eval, --effects, --set-param, --edit, --layers, --layer-ops, --media, with exactly the same inputs as Work A3. Save the outputs to desktop/evidence/golden-after/.

E2. Byte comparison. Compare every golden-after output with golden-before byte by byte (hash per file pair). Required result: all identical. Even one difference means the phase has not passed: trace the difference to the diff, determine whether it is a behavior change (cancel it) or a difference that already existed before the refactor and is unrelated (prove it from the before golden and the originating phase notes). The comparison result table per route goes into the report.

E3. Preset roundtrip. Repeat the Phase 4 roundtrip proof on both presets from the final code state: serialization results must be identical as before, and both source preset hashes remain the same as the Section 4 A5 references.

E4. After GUI. Take the same screenshots as the before GUI golden, from the same program state, save them to desktop/evidence/ with clear paired names (for example shell-default-after.png). Any visual difference is explained; an unexplained difference is considered a behavior change.

E5. Rule audit. Grep and prove: 0 comments in all final .rs files, 0 stubs and placeholders (todo, unimplemented patterns, and similar markers), 0 new hardcoded lists (show that there are no new list literals in the diff), Cargo.toml unchanged (or the change recorded per Section 2), and the final file count and line count per file written completely in the report.

E6. Final clean build. Run the full build once more at the end, complete output into desktop/evidence/build.log, 0 warnings 0 errors.

## SECTION 9 — ANTI-HALLUCINATION GATES

All ten gates are required. Skipping one gate makes the entire report untrustworthy.

1. Every number in the report (file counts, line counts, route counts, diff statistics) comes from tool output you ran in this run (line counters, hashes, diff), not from memory or estimates. A number whose tool you cannot show, do not write.
2. The before golden is taken before code is touched. Time order is proven from the work notes and the existence of the before copy. A golden taken later cancels the phase.
3. The attached diff is the final state's diff against the before copy, complete and untruncated. A hand-made summary diff is not a substitute.
4. Every line that did not move as it was is recorded as an edit pattern in the move map. There is no "other" category.
5. The golden byte comparison table names every route one by one with an identical or different result. A route missing from the table is considered untested.
6. Preset hashes are written before and after, and both are the same as the previous phase references.
7. Cargo.toml: state whether it changed or did not change. Changing without a capital-letter explanation in the report means failure.
8. After screenshots are taken from the final build, not from a mid-refactor build.
9. No identical-behavior claim for anything without a comparison. What is not in the golden and not in the screenshots is stated as unproven, not claimed safe.
10. The report is written in the Section 10 format order. Failure findings and out-of-scope findings are written in their own sections, not hidden in the middle of good news.

## SECTION 10 — REPORT FORMAT AND PASS CHECKLIST

Add the Phase 9 report to the end of MOTIONCRAFT-REPORT.md with exactly this section order:

1. One-paragraph summary: what was split, how many files before and after, and your initial verdict.
2. Before inventory: file list, lines per file, responsibility map per file.
3. Target module map as planned before execution.
4. Work notes per stage: modules created, lines moved, build and quick regression results per stage.
5. Final structure: list of all final files, lines per file, responsibility per file in one sentence.
6. Diff statistics and move map summary, including the forced edit pattern list.
7. Regression and golden byte comparison table per route.
8. GUI evidence: paired before and after screenshot list.
9. Rule audit: comment, stub, hardcoded grep results; Cargo.toml state; preset hashes before and after.
10. Out-of-scope findings (bugs or bad names you found but did not touch).
11. Obstacles and failures as they are, including cancelled stages if any.
12. Artifacts: list of all evidence files this phase produced with their paths.
13. The PASS checklist below, filled in honestly one by one.

Phase 9 PASS checklist. The phase only PASSES if every line is met:

- The final structure has more than 7 files with clear responsibility per file, still one package and one Cargo.toml, without a workspace and without a crates folder.
- There are no generically named leftover catch-all files; every module is named after its contents.
- The complete final-state diff is available at evidence/phase9.diff and consistent with the move map.
- All Phase 1 through 8 headless routes are identical byte for byte with the before golden.
- Both preset roundtrips are identical and the source hashes do not change.
- After GUI screenshots match the before ones in the same state.
- Final build 0 warnings 0 errors, recorded in build.log.
- Comments 0, stubs 0, new hardcoded items 0.
- No feature added, removed, or renamed; no bug fixed midway.
- The report follows this 13-section format and all Section 9 gates are met.

Close the report with one verdict line: PASS or FAIL, followed by the words FULLY COMPLETE only if PASS.

## SECTION 11 — DEOB2 DOCTRINE

deob2 is this project's behavior reference: the deobfuscated web version of MotionCraft, and every behavior answer is read from there, not guessed. Around 20 percent of behavior genuinely is not in deob2; that part is never guessed, but reported as reference not found. This doctrine remains in full force, and precisely because of that this phase barely touches deob2 at all: a structural refactor asks no new behavior questions. Every decision in this phase is a decision about code's home, not about behavior. If midway through the work a question arises whose answer is behavior (evaluation order, default values, operation semantics), that question is outside this phase: do not decide it, do not open deob2 to decide it in this run, record the question in the out-of-scope findings, and preserve the code's behavior as it is. The code running today is the behavior truth for this phase; deob2 is the behavior truth for feature phases.

## SECTION 12 — CLEAN-ROOM XML BOUNDARY

The effect definitions in the project's effects folder are copyrighted works belonging to MotionCraft Creative. The clean-room phase to rewrite those definitions from purely functional facts is a separate future phase with its own prompt, and is NOT part of this phase or any currently running phase. For this phase the boundary is simple: do not touch, move, rewrite, or make effect definitions refactor material in any form. What may move in this phase is only this project's own Rust code. The catalog keeps loading its data from source files as before; that loading method does not change in this phase. If refactoring the catalog module makes you want to change how effect data is read or written, stop: that is a behavior change and out of scope.

## CLOSING

Work in one run: inventory and golden first, module map second, staged split third with build and quick regression at each stage, diff and move map fourth, full verification fifth, report last. Do not reverse this order, do not take shortcuts at any gate, and do not claim anything whose artifact you cannot show. The expected final result is simple to say and expensive to prove: exactly the same code, exactly the same behavior, a far clearer home, and one diff proving all three. Later phases will stand on the structure you produce; every shortcut you take today becomes debt paid by the next phase with interest. Conversely, a clean structure proven identical makes every later feature phase cheaper, safer, and easier for humans to judge. So work this phase as if you yourself will inherit the code tomorrow morning, because in the true sense that is exactly what happens: your report is read, your diff is examined, and your name as executor is attached to the result.
