DEAD CODE REPORT

Functions found in the original engine during modular decomposition that have no remaining callers in the application (preserved in their respective modules rather than silently deleted):

1. showOmProjectDialog (src/core/runtime-project.js)
   Legacy project creation modal replaced by openNewProjectModal in src/ui/home-screen.js.

2. omFillRecent (src/core/runtime-project.js)
   Legacy recent-projects list filler with no remaining callers.

3. omMultiTc (src/ui/desktop-multi-select.js)
   Legacy multi-select timecode helper with no remaining callers.
