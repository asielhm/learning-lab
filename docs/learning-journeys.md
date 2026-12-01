# Guided lesson pages

Published teaching units now open as short, addressable lesson screens. The
shared reader separates the opening, individual concepts, practical
investigations, examples, checks, games and final revision invitations. English
school units use Back / Next / Investigate; OAQ and OAF keep Spanish controls.
The lesson-page menu and stage buttons allow students to revisit any explanation.
Pages visited are not described as mastery or assessment marks.

Each screen has a stable `?step=...` address. Back/Forward, refresh, original
content anchors and existing investigation links are supported. The single
document stays mounted while students navigate, preserving apparatus state,
measurement tables, graphs, construction work and recorder instances. Laboratory
controls, apparatus, charts and notebooks stay together on investigation pages.
Chemistry and physics practicals have corresponding Explain pages that restore
the selected investigation when returning from another activity.

`assets/lesson-journey/pages.json` lists all 70 integrated teaching pages. Revision
simulators, standalone games, teacher pages and the embedded GDC trainer retain
their existing dedicated workflows. External Heart Lab is still an external
activity. Quiz/game banks, grades, Google files and recording rules are unchanged.
Changing screens does not send results. Visited screen IDs alone are stored in
sessionStorage, scoped to the lesson path, with graceful fallback if unavailable.

`tools/build_learning_journeys.py` adds the reader assets idempotently. The shared
branding pass calls it, preserving the new layout after normal page generation.
The small synchronous entry-URL capture runs before existing deferred instrument
modules can replace the original hash with their default model.

The source content remains available without JavaScript. `?view=all` provides
printable notes. Printing reveals the lesson text and all book/Olympiad chapters;
the reader navigation is omitted. No lesson content is deleted or copied into
separate documents, avoiding divergent versions and repeated simulator resets.

Validation commands (serve with `python3 tools/serve.py --port 8068`):

```
node tests/learning-journey-browser.cjs
node tests/learning-journey-labs.cjs
node tests/organic-intro-browser.cjs
LEARNING_LAB_BASE_URL=http://127.0.0.1:8068 node tests/game-dashboard-browser.cjs
python3 tests/assessment-preparation.py
python3 tools/validate_catalog.py
node tests/google-records-server.cjs
```

The reader suite traverses every screen on all integrated pages, checks nonempty
content, reload/history/deep links, language, focused headings, printable/no-JS
fallback and three desktop widths. Lab checks use the actual apparatus setup,
physics playback and recording of local evidence, then navigate away and back.
Private Google endpoints are mocked or blocked in browser tests.
