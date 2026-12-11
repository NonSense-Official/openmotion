# Notes on unused code

The three legacy helpers below are no longer called by any active path since
the code was split into modules. Their names are recorded here so they are not
searched for again while cleaning up the core and interface modules.

- `showMcProjectDialog` in `src/core/runtime-project.js`: the legacy dialog
  whose role is now held by `openNewProjectModal` in `src/ui/home-screen.js`.
- `mcFillRecent` in `src/core/runtime-project.js`: the legacy recent-project
  list filler, no longer included when the application starts.
- `mcMultiTc` in `src/ui/desktop-multi-select.js`: the legacy multi-select
  marker, replaced by a full panel refresh.
