# Knowledge folder: Marisol, Orchestrator (`orchestrator`)

`orchestrator` reads this folder **before every answer**. Put documents here that only this agent needs, or that it should treat as its most specific and current source.

## What belongs here
- Standing instructions from the consultant (priorities, preferred answer length, topics to avoid)
- Notes on which expert combinations worked well for past questions
- Past combined answers worth reusing as examples
- Anything newer than the shared research in `docs/` that changes this agent's area

## What doesn't belong here
- General project research that every agent needs. Put that in `docs/` and add it to `docs/README.md`.
- Passwords, API keys, bank or card numbers, Social Security numbers, or other secrets. This folder is committed to Git.
- Personal data about employees, applicants or customers beyond what the task strictly needs.

## How to add a document
1. Name it `YYYY-MM-DD-short-description.ext`, for example `2027-01-15-roaster-quote-perla.pdf`.
2. Prefer Markdown (`.md`), text, CSV, XLSX or PDF. Markdown is easiest for agents to read.
3. Start Markdown notes with one line saying the source and date, e.g. `Source: broker email, 2027-01-15`.
4. Remove or rename files that are out of date, so the agent doesn't rely on old information.
