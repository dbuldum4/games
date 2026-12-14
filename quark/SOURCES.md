# Quark answer sets

Every round scores guesses locally against the same published snapshot. Daily and Unlimited use separate question pools. The date determines the Daily selection. No service sees a guess or makes a scoring decision.

## Preparing a release

Answers live in [data/](data), one JSON file per prompt. [index.html](index.html) is generated from them and [page.html](page.html). See [tools/README.md](../tools/README.md) for the file format and the full workflow. From the repo root with Python 3.10+, PyYAML and Node installed, run

    python quark/prepare.py --report review.json
    node tools/trivia.cjs build quark
    node quark/check.cjs

The script reads the pinned revisions in [inputs.json](inputs.json) and merges new names and spellings into the data files. To replay a snapshot without downloads, add `--offline DIR` and put each raw input in DIR under its manifest key. The report is for review and stays out of the game.

Start with the question's scope. For a new category, choose a relevant registry or a specific dictionary sense in [prepare.py](prepare.py). Check the report for missing branches, ambiguous abbreviations, near duplicates and terms outside that scope. Edit names, points and aliases directly in the prompt's data file. Put unwanted imports in [exclude.json](exclude.json) so the next run doesn't add them back. To refresh a source, update its revision, run the script, review the diff of the data files and commit the inputs, data and generated HTML together.

Existing answers keep their points when sources are refreshed. New imports default to 85 points, or to a guess from a common-word list for ordinary words. Aliases score as their answer. Each prompt keeps one 100-point answer. Points follow the rubric in [tools/README.md](../tools/README.md).

## Data credits

- [Open English WordNet](https://github.com/globalwordnet/english-wordnet) by the Open English WordNet team, derived from Princeton University WordNet, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Quark selects and filters noun branches, merges spellings and adapts synonyms for play.
- [Mathlib 1000+ theorems](https://github.com/leanprover-community/mathlib4/blob/master/docs/1000.yaml) supplies theorem names. For recently proved results, see the [Lean and Mathlib statement](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) and the [Clay update](https://www.claymath.org/news/millennium-prize-problems-update/).
- [PUDL](https://github.com/catalyst-cooperative/pudl) supplies [EIA](https://www.eia.gov/electricity/annual/) energy source labels. Editorial entries also cover experimental generation.
- [GitHub Linguist](https://github.com/github-linguist/linguist) and [mime-db](https://github.com/jshttp/mime-db) supply language names and file extensions.
- [D3 Celestial](https://github.com/ofrohn/d3-celestial) supplies star names and [Plotly datasets](https://github.com/plotly/datasets/blob/master/volcano_db.csv) supplies volcano names.
- [Google 10,000 English](https://github.com/first20hours/google-10000-english) provides the word frequency signal.

## WordNet notice

This software and database is being provided to you, the LICENSEE, by
the Open English Wordnet team under the Creative Commons Attribution 4.0
International License (CC-BY 4.0).

Open English Wordnet 2026 Copyright 2026 by the Open English Wordnet team.

Permission to use, copy, modify and distribute this software and
database and its documentation for any purpose and without fee or
royalty is hereby granted, provided that you agree to comply with
the following copyright notice and statements, including the disclaimer,
and that the same appear on ALL copies of the software, database and
documentation, including modifications that you make for internal
use or for distribution.

WordNet 3.1 Copyright 2011 by Princeton University.  All rights reserved.

THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR
IMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-
ABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE
OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT
INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR
OTHER RIGHTS.

The name of Princeton University or Princeton may not be used in
advertising or publicity pertaining to distribution of the software
and/or database.  Title to copyright in this software, database and
any associated documentation shall at all times remain with
Princeton University and LICENSEE agrees to preserve same.

