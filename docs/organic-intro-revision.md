# Introductory organic revision

Alcohols/carboxylic acids and esters each have their own 60-question bank and
preparation page. The supplied Y10 worksheet informs definitions, identification,
naming, condensed/molecular formulas, atom counting, numbering and simple
structural isomer comparisons. Its reaction/production exercises are intentionally
excluded from revision. The worksheet file is not published on the platform.

The former mixed introductory category is removed from the general organic quiz;
its other 70 questions retain their original IDs and content. The alcohol/acid
topic remains `y10-alcohols-acids`, with new foundations question IDs to avoid
reinterpreting historical answers. Esters use `y10-esters`.

Only Test yourself submits these quiz answers. Name, class and teacher are
required with a matching Google deployment. Current public bank signatures and
QuestionBank.gs agree; an outdated deployment keeps the revised quizzes local.
Existing historical rows and the teacher password are preserved.

The owner must replace the three current files linked from teacher/setup.html
in the existing Apps Script project and deploy a new version at the same URL.
No private Google deployment or live student rows were changed during testing.

Validation: 1,690 questions across 26 banks, preparation coverage, catalogue links,
Apps Script scoring/authentication and separate-topic aggregation tests. Browser
checks complete both introductory tests, verify 100% scores and ten unique
receipts each, required identity, zero practice submissions, stale-server local
fallback, dashboard topic coverage, and desktop widths 1366/1440/1920.

Rebuild with tools/build_alcohols_questions.py, tools/build_esters_questions.py,
tools/build_organic_revision.py, then tools/build_google_question_bank.py.
