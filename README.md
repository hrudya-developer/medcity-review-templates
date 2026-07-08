# Medcity Review Widget — Template-Based (No API, No Backend)

Pure static HTML/CSS/JS. No Node.js, no API key, no billing, no server at
all. Upload these 4 files anywhere — Hostinger static hosting, GitHub Pages,
literally any web host — and it works immediately.

## Files

```
index.html
style.css
config.js   ← edit courses, branches, GBP links, templates here
script.js   ← logic (you shouldn't need to touch this)
```

## How it works (since there's no AI)

Instead of an AI rephrasing the student's experience, each review is built
from three parts:

```
[OPENER]  +  [student's own experience text]  +  [CLOSER, ~75% of the time]
```

Openers and closers are separate pools that combine independently — this is
the key design choice. Rather than a flat list of hundreds of full
sentences (repetitive to write, and eventually repetitive to read), openers
and closers multiply together:

- **Positive:** 35 openers × 30 closers (+ the option of no closer) ≈
  **1,085 structural combinations**
- **Negative:** 25 openers × 26 closers (+ no closer) ≈ **675 combinations**

On top of that, the actual authenticity comes from the student's own typed
experience text being inserted directly — never paraphrased or invented —
so even the same opener+closer combo reads differently across different
students.

### Example

Student types: *"the teachers were really supportive and I improved a lot"*

Opener picked: `"Went with {course} at the {branch} branch after some research."`
Closer picked: `"Turned out to be a good call joining here."`

Result:
> "Went with IELTS at the Kochi branch after some research. The teachers
> were really supportive and I improved a lot. Turned out to be a good
> call joining here."

A different pair of picks produces a genuinely different-sounding review,
even for the exact same student input.

## Tuning review quality

All wording lives in `config.js` → `TEMPLATE_PARTS.positive` /
`TEMPLATE_PARTS.negative`, each with `openers` and `closers` arrays. Add,
remove, or edit freely — no need to touch `script.js`. Available
placeholders in openers/closers:

- `{course}` — selected course
- `{branch}` — selected branch
- `{mode}` — online/offline (lowercase)
- `{keyword}` — a rotating SEO-relevant phrase from `KEYWORD_BANK` (only a
  few closers use this, so it doesn't feel forced)

Adding even 5 more openers or closers meaningfully grows the combination
space — openers and closers multiply, so growth compounds fast.

## Duplicate detection

Every generated review is saved to the browser's `localStorage`. New
reviews are checked against past ones with a word-overlap similarity test;
if too similar, it tries again with a different template pair (up to 5
attempts). Note this only catches duplicates **on the same browser** — it
won't catch two different students on two different phones getting the
same template + similar experience text. Given the number of templates ×
courses × branches × actual free-text experience combinations, exact
duplicates across users should be rare, but if you want a stronger
guarantee, this same logic can be moved server-side later.

## Optional: submission logging

If you later want a structured log (name, course, branch, rating, review
text) for your internal team, set `LOG_ENDPOINT` in `config.js` to a
backend URL — the `medcity-review-app` Node.js project from earlier already
has a working `/api/log-submission` endpoint you could deploy separately
for this, completely independent of review generation. Leave it as `null`
to skip logging entirely (default).

## On keywords

`KEYWORD_BANK` entries are starting-point guesses — swap in your real
target search phrases per course for better SEO/GEO alignment.
