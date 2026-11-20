# Google Sheets results

Install using the platform's [`teacher/setup.html`](../teacher/setup.html). This deployment is not connected until the spreadsheet owner creates it and its `/exec` URL is set in `assets/records/config.json`.

The sheet ID is prefilled from the user-provided spreadsheet. Run the visible `setupLearningLab` function in the editor to add Answers and Sessions without changing existing tabs. `resetTeacherPassword` issues a new password. Both wrappers call `requireOwner_`, which requires a nonempty active Google email matching the effective execution user. In the owner-executed web app, anonymous users and other signed-in accounts cannot initialise the sheet or reset the password. Keep the existing Execute as Me deployment setting. Authorising the script in the editor may request the additional user email scope. Internal helpers still end in `_` and cannot be called through `google.script.run`. Do not remove the owner check from the visible wrappers. The other public entry points are `doGet`, `doPost`, `loginTeacher`, `logoutTeacher` and `getTeacherResults`. `doGet` returns a login shell with no records (or public question-bank metadata for the capability check); `doPost` is write-only and returns an acknowledgement, never student data. Each read requires a server-issued, one-hour teacher token stored in Google's script cache. Logout removes that token, and resetting the teacher password invalidates all tokens. Password salts/hashes live in Script Properties; neither passwords nor tokens belong in GitHub or chat. Tokens remain in dashboard memory and clear on reload. The randomly generated 40-character password avoids relying on a weak classroom password. Failed sign-ins have a shared, server-side rate limit.

The Google web app must execute as the owner and allow Anyone to reach its login/submission endpoints. The underlying sheet stays Restricted. No service-account credentials, public sheet exports, or client-side password gates are used. The deployment URL is public routing configuration, not a secret. Anyone with it can send submissions; student identities are self-reported. This is suitable for formative practice rather than tamper-proof assessments. Correctness is calculated server-side from the canonical question bank, not a posted score.

Every submitted answer has a stable session/ordinal ID. Writes use ScriptLock; repeated deliveries do not duplicate answers or summaries. A retry repairs a missing session summary after a partial write. Invalid courses, question IDs, answer options, identities and counts are rejected. Text that could be interpreted as a spreadsheet formula receives a zero-width prefix. The original tab headers must match; mismatched tabs cause a setup error rather than overwriting data. Keep the Answers and Sessions tabs as generated.

The browser posts a hidden form to Google and waits for a Google-origin `postMessage` receipt with a random nonce and matching event ID. Only acknowledged answers are removed from the pending queue. Failed deliveries retry after 20 seconds, on reconnect, or manually. Pending records use sessionStorage, not persistent shared-device storage; closing the tab can discard them. Apps Script quotas/availability can delay saves. The dashboard's 50-row pages are filtered server-side; all data stays on Google. Its accuracy metric is total correct answers divided by total answered questions across the selection.

Update `QuestionBank.gs` with `python3 tools/build_google_question_bank.py` after changing any source question bank, then deploy a new Apps Script version. The static website cannot update the owner's Google deployment itself. Current scope is all 26 revision question banks / 1,690 questions. Inline lesson/model checks, practical notebooks, gas-law object explorations, the external Heart Lab and guided GDC practice are not recorded.

Run `node tests/google-records-server.cjs` for backend validation, authentication, scoring, deduplication and partial-write tests against a simulated Apps Script runtime. Run `node tests/google-records-browser.cjs` with a local static server for the browser's identity flow, receipts, retries, queued reloads and mobile UI. These tests cannot replace a final live Google deployment check.

## Required class and teacher names (record format 2)

New Test yourself quizzes require student name, class and teacher name in the browser and on the server. Teacher is appended as the last column in both tabs to retain all original column positions and records. `setupLearningLab` and authenticated reads/writes recognise the exact old headers and append only the missing Teacher header. Earlier rows remain blank in that column. The existing teacher password is preserved. Queued format-1 answers from before the upgrade remain accepted, with class/teacher optional, so an upgrade does not discard outstanding work. Format 2 rejects missing or whitespace-only class/teacher fields. Teacher is fixed for the session and included in answer and summary rows; dashboard filtering is case insensitive.

The owner must copy the updated Code.gs, QuestionBank.gs and Dashboard.html into the existing Google project, run setupLearningLab, and deploy a new version under the same URL. The current website sends format 2; the original Google deployment rejects it until upgraded, leaving answers queued rather than acknowledging a record that omits the teacher. The new dashboard header and its Google tab favicon use the public HTTPS PNG via HtmlService.setFaviconUrl. This cloud environment cannot update the Google project on the owner’s behalf.

## Test-only recording and missing summaries

Practice and focused retry sessions never enter the browser queue. Identity fields are visible and required only in Test yourself mode. The server ignores old clients’ practice/retry posts before writing personal data; dashboard queries also exclude historical practice/retry rows without deleting them. Pending practice records from before this policy change are removed from the current tab queue.

Google may return text-formatted numbers and booleans as strings. normalizeRow_ applies the known schema before identity comparisons, score calculation, and completion checks. repairTestSummaries_ reconstructs a missing Sessions row from a complete, internally consistent set of test answers with unique positions and question IDs. Setup and authenticated dashboard reads run this repair under ScriptLock. It never invents answers or summaries for incomplete tests and is idempotent. Thus a completed test that reached Answers but missed Sessions can be recovered after updating the Google files and running setupLearningLab.

## Saved-teacher dropdown

getTeacherResults also returns teachers: the sorted, case-insensitively deduplicated nonempty teacher names from all test-mode Answers and Sessions rows. This includes partial tests and remains independent of the current query, selected course/topic, view and pagination. The list is available only after requireTeacher_ has authenticated the caller. The dashboard builds native select options as text, preserves the selected teacher across refreshes and empty results, and clears names on logout. Selection uses exact case-insensitive matching, so Rivera does not accidentally include Rivera-Smith. Deploy the updated Code.gs and Dashboard.html together to enable it. No sheet schema or password change is needed for this update.

## Multiple dashboard filters

Teacher, Course and Topic now use native disclosure dropdowns with checkboxes, Select all/Clear/Done, selection summaries, outside-click and Escape closing, and viewport-aware positioning. Null represents All, including historical records without a teacher; an empty array represents none and returns zero rows. Nonempty arrays match any selected value within that group, with exact case-insensitive comparison; the three groups and student/class search combine with AND. The results endpoint still accepts legacy scalar filter values, so existing deployed dashboards keep working while the owner updates. Selection arrays and complete teacher choices survive pagination and zero-result searches; teacher identities and all selections clear on sign-out. Every read still checks the teacher token before processing filters.

Copy Code.gs, QuestionBank.gs and Dashboard.html and deploy a new version to activate these controls in Google. There are no new spreadsheet columns or password changes for this update.


## All-course release and automatic recording readiness

Use [UPDATE.md](UPDATE.md) or the platform update guide. The download bundle contains the exact current Code.gs, QuestionBank.gs, Dashboard.html and instructions. Existing results, sheet columns and the existing password are preserved. The server bank includes eight Y7 Maths banks (including the original algebra, Algebra II and Statistics), six Y9 Science banks, six Y10 Chemistry banks and six Y10 Physics banks.

Run `python3 tools/build_google_question_bank.py` after editing any bank. It writes the full scoring source, public `assets/records/banks.json` and a reproducible update ZIP. A SHA-256 fingerprint covers each course and its canonical question IDs, prompts, categories, difficulty, options and answers. Changes to questions therefore require matching static and Google versions.

A GET with action=capabilities and a valid random nonce returns protocol-3 public bank metadata through a Google-origin postMessage. It reads no student sheet and discloses no private teacher names, login token or scores. The browser checks the Google origin, nonce, protocol and exact local bank signature, then hashes the question JSON actually loaded so stale cached questions cannot enable recording. The 20 additional course wrappers use data-recording=auto and enable identity collection and Test yourself recording only after a match. Otherwise they clearly offer local scores/reviews. The original four quizzes keep their existing recording during the upgrade. New posts still use record format 2 and optionally include bankSignature; a mismatch is rejected before any sheet write.

Authenticated results include complete class choices, all course/topic choices from the bank catalogue plus historical tests, and full-selection topic summaries. Class filtering uses the same OR-within / AND-between semantics as the existing menus. Accuracy is weighted by question count. Topic labels are human-readable; underlying stable topic IDs remain in the sheet. Choices and rows are removed from the UI on logout; every read remains protected by the existing teacher token.

Local server/browser checks cover all 26 banks, identity requirements, recording gates, old/stale deployment fallback, record receipts, session repair and aggregation without live writes. A live test after the owner publishes the Google version remains necessary to verify Google authorisation, spreadsheet access and quotas.

## Recorded question games

The game catalogue includes 46 recording entries / 245 rounds (45 student games; Voltvale has two topic parts) across Y7 Maths, Y9 Science,
Y10 Physics and Y10 Chemistry. Public `assets/records/games.json` fingerprints
match the catalogue appended to QuestionBank.gs. The capability endpoint returns
`gameManifest` separately, preserving protocol-3 revision compatibility. Old
deployments leave games in local practice without collecting identity.

Students explicitly choose Play for my teacher and provide name, class and teacher.
Only completed game rounds are queued, with stable event IDs and Google receipts.
Practice, tricky-round retries, picture creation and free experiments are excluded.
GameAnswers retains first/final responses, attempts, hint/reveal flags and stars;
GameSessions aggregates completed games. Individual rounds remain visible for
unfinished games. Setup and authenticated reads repair complete missing summaries.
No existing revision tabs, bank signatures or passwords are changed.

Y9 picture, vocabulary, transport and Y10 Molecule Mission solutions are checked against the server
catalogue. Other interactive game models report their evaluated final construction;
these rows are labelled “Game model feedback; self-reported”. Stars are derived
server-side from attempts and assistance, with revealed solutions worth zero.
Attempts and identities remain self-reported, so these are formative learning records.
Game points and revision accuracy are never combined. Teacher login, filters and
pagination protect both game views in the existing private dashboard.

`tools/build_google_question_bank.py` regenerates the catalogue, matching package,
preparation references and public coverage. See `docs/assessment-coverage.json`
for question/round links to the preceding teaching reference.

Runehaven adds six four-checkpoint level sessions (24 quests, 72 authored variants).
The server validates the chosen canonical variant and collected expression using
the same safe non-evaluating parser as the client. Matching terms must be fully
collected. First/final answers include the prompt so variant changes after a
worked example remain understandable. Hints and worked-example use cap stars at
one; full rewards require a subsequent fresh answer. Portraits and hero names
are local, separate from the required student name/class/teacher recording form.

The alcohol/acid and ester introductory simulators have 60 questions each, with
distinct topics. Alcohol/acid replacement questions use new foundations IDs to
keep historical records unambiguous. The general organic bank has 70 questions.
After a bank change the owner redeploys the Google project; matching signatures
protect recording from a stale web or Google version.
