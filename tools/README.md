# Quark and Tensor answer data

Quark and Tensor ship as one self-contained `index.html` each, but nobody edits that file. It is compiled from:

- `<game>/page.html`: the page, styles and game code, with a `/* DATA */` slot
- `<game>/data/NNN-slug.json`: one file per prompt

```bash
node tools/trivia.cjs build            # rebuild both pages
node tools/trivia.cjs build --check    # what CI runs: fails if a page is out of date
node quark/check.cjs && node tensor/check.cjs
```

No AI model is called from this repo. Curation and tiering happen in ordinary agent or editor sessions that edit the data files, and the build and checks keep the results consistent.

The build also validates the data. It fails on an unknown subject, a prompt without exactly one 100-point answer, a gap in the ids, or a spelling that would match two different answers.

## Prompt files

```json
{
 "id": 116,
 "subject": "Math",
 "title": "Name a theorem in mathematics.",
 "fact": "Shown after the 100-point answer.",
 "answers": [
  {"name":"Pythagorean theorem","points":10,"aliases":["Pythagoras","a2+b2=c2"],"source":"editorial"},
  {"name":"Ham sandwich theorem","points":100,"source":"editorial"}
 ]
}
```

- `id` is permanent. Saved games and the Daily schedule refer to prompts by id, and `match()` uses it for prompt-specific spelling rules. The file name starts with the zero-padded id. Retire a prompt by taking it out of the schedule in `page.html`, never by deleting or renumbering it.
- `points` is one of 10, 15, 30, 60, 85 or 100. Each prompt has exactly one 100-point answer.
- `aliases` are other accepted spellings. They score as the answer and don't count toward its size. Matching ignores case, accents, spaces and most punctuation.
- `source` says where an answer came from: `editorial` for hand-picked answers, otherwise the import (`GitHub Linguist`, `Volcano DB`, a Tensor feed name and so on).
- Optional: `fact` is shown after that answer. `url` (Tensor) adds a "View source" link.
- Optional on a prompt: `"reviewed": "2026-12-14"`, the date of its last tier review.

## Imports (build time only)

The pages never fetch anything. Imports read pinned revisions of public sources and merge them into the data files. New names join at 85 points (or a word-frequency guess in Quark). Existing answers keep their points, and new spellings become aliases.

```bash
python quark/prepare.py --report review.json   # sources pinned in quark/inputs.json
node tensor/import.cjs --dry-run               # sources pinned in tensor/sources.json
node tensor/import.cjs
```

To refresh a source, change its revision, run the import, review the diff of `data/`, rebuild and commit everything together. When you remove a bad import from a data file, also add it to `quark/exclude.json` or `tensor/exclude.json`, or the next import brings it back. Both files use the format `{"<prompt id>": "Name|Other name"}`.

Tensor's `models` feed is LiteLLM's `model_prices_and_context_window.json`. It's a registry of about 2,000 model IDs with capability flags such as `supports_vision`. The importer uses it to keep prompts like "a model that accepts video input" current with new releases. It's pinned like every other feed, so new models arrive only when you bump the revision.

## Tiers

Points price how few players would think of an answer for this prompt. A person or an agent session sets them by judgment, using this rubric. Judge familiarity within the category ("Lead" is an obvious element even though the word has other meanings), for the game's audience: curious adults for Quark, people who follow AI news for Tensor.

| Points | Rarity | Who names it | Typical count |
|---|---|---|---|
| 10 | Stardust / Bit | The first answers most players would give | about 3–6 |
| 15 | Meteor / Byte | Very familiar, named by many | a handful more |
| 30 | Comet / Kilobyte | Familiar to an interested layperson | |
| 60 | Nova / Megabyte | Needs real interest in the subject | |
| 85 | Supernova / Gigabyte | Deep cut: specialists, enthusiasts, long tails | usually the majority |
| 100 | Quasar / Terabyte | One featured answer per prompt, with a `fact` | exactly 1 |

Imports arrive at 85. Promote the ones that are genuinely well known. Leave names you don't recognize at 85 rather than guessing. Don't change the 100-point answer without also rewriting the prompt's `fact`.

```bash
node tools/trivia.cjs review quark --next 10      # next unreviewed prompts, answers grouped by points
node tools/trivia.cjs review tensor --stale       # prompts whose spread looks wrong
node tools/trivia.cjs review tensor --cross       # 85-point answers that are top answers elsewhere
node tools/trivia.cjs set quark 79 60 Laki "Mount Agung"   # move answers (by name or alias) to 60 points
node tools/trivia.cjs review quark --done 79 80   # record today's date as "reviewed"
```

`review` marks imported answers with `*` and warns about a lopsided spread: no 10-point answers, too many of them, or a large import bucket left at the default on a prompt nobody has reviewed. Big long-tail lists (every volcano, every star name) correctly keep most answers at 85: promote the names an interested player could plausibly type, not a quota. A prompt's `"reviewed"` date records the last full pass. Review a prompt again when it gains many answers.

## Curation checklist (for a person or an agent session)

1. Edit only `data/*.json`, `exclude.json`, the import scripts and their pinned inputs. Then rebuild and run both checks.
2. Every added answer needs a verifiable source: an import, or `"source": "editorial"` for something you checked by hand. Don't add answers you can't verify.
3. Before adding a spelling, make sure it doesn't match another answer in the same prompt. The build reports it if it does.
4. A new prompt gets:
   - the next free id and a `subject`
   - a `title` that starts "Name …"
   - at least 30 distinct answers (Tensor's checks enforce its floors)
   - exactly one 100-point answer, with a `fact`

   In Tensor, every id from 140 up joins Unlimited automatically. In Quark, add the id to `unlimitedPool` in `quark/page.html` and update the pool sizes that `quark/check.cjs` asserts. Changing the Daily pools reshuffles future Daily games, so leave them alone unless that's the intent.
5. After adding answers, set their points by the rubric above (`set` is easier than hand-editing a long file), then record the review with `review <game> --done <ids>`.
6. Commit the data and the rebuilt `index.html` together.
