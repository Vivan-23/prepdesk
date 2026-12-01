# Answer-key audit — 1 December 2026

All **2,775** question records were checked for valid answer indices and nonduplicate options. No structural failures were found. Structural validity is not proof of a correct answer.

Independent stem-based calculations cover **959** numeric, pattern, direction, and code questions. They found **40 wrong keys** and **45 questions without a safely matching correct option**. Three additional imported verbal keys were corrected after language review. Five original vocabulary items with overlapping choices and one ambiguous sentence-correction item were withheld.

The imported `quantitative-aptitude-ebook` source contains systematic incorrect calculations and misleading worked explanations. Its remaining **779** unsupported items are withheld until independently reviewed. They are not all proven wrong. The 114 independently verified ebook items remain active with independently calculated explanations, including the corrected sum 1 through 10 = **55**.

## Result

| Outcome | Count |
| --- | ---: |
| Confirmed keys corrected | 43 |
| Withheld from practice | 830 |
| Active questions | 1,945 |
| Remaining questions requiring semantic review | 913 |

The 120 original vocabulary items were reviewed for their intended synonyms/antonyms and ambiguous alternatives; five were withheld. These language reviews are not counted as independent mathematical checks. The 913 remaining items have passed structural checks only; they are not certified correct. Image-based questions and complicated imported problems require dedicated subject review.

## Records and reproducibility

### Follow-up: committee questions

All 16 committee questions were checked again by enumerating every possible subset of people. The active question has the correct answer, 756. All 15 ebook committee questions are already withheld, including nine with no correct option and one with a wrong key despite a valid option. Five have correct keys but remain withheld pending repair/review of their worked explanations.

The reported 5-men, 3-women, 4-person committee question has **65** possible committees: C(8,4) − C(5,4) = 70 − 5. Its options (52, 56, 60, 64) contain no correct answer, so it stays out of practice and its past attempts are excluded from accuracy. Regression tests cover this question and all 16 committee calculations.

- `answer-key-audit.json` preserves the before-correction findings, options, marked answers, expected results, and manual findings.
- `answer-key-overrides.json` preserves corrected keys and quarantine metadata across re-imports.
- `node scraper/audit_answer_keys.cjs` runs the independent checks again.
- `node scraper/audit_bank.js` runs structural and attribution checks.
- Regression tests check active solvable questions and historical score repair.

On the next Aptitude reload, the app refreshes its cached bank, regrades affected answers, rebuilds affected review intervals, and recalculates session scores. Withheld attempts are retained in browser storage but excluded from current accuracy/review calculations. Withheld session answers are retained in `auditExcludedAnswers`; original session question IDs are retained in `auditOriginalQuestionIds`. Repeating the repair does not change already repaired data.

Language evidence: [Cambridge: get](https://dictionary.cambridge.org/dictionary/learner-english/get), [Cambridge: keep your temper](https://dictionary.cambridge.org/us/dictionary/english/keep-temper), [Dictionary.com: catch a Tartar](https://www.dictionary.com/browse/catch-a-tartar).
