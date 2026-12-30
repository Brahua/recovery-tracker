---
name: linear-sync
description: Bring the Linear project "Recovery Tracker" in step with this repo. Use when a task is created, started, finished, changed or canceled, when a module is opened or closed, or when the user asks whether Linear is up to date.
argument-hint: "[module or task, e.g. 11 or 11-02; empty = everything]"
---

# linear-sync

The repo is the source of truth and the sync goes one way: repo to Linear. `docs/linear.json` holds the approved modules and tasks and says which milestone and issue belong to each. Write everything in Linear in plain Spanish. Same format as Paw Tracker and brahua-web, adapted to this repo.

## Structure

| In the repo | In Linear |
|---|---|
| `README.md` and `RECAP.md` | Project page |
| Module in `docs/linear.json` | Milestone, `11 · Progreso y análisis` |
| Task in `docs/linear.json` | Issue, `11-01 · <verb phrase>` |
| Checkboxes in `tasks/todo-*.md` | Summarized as steps inside the issue, never one issue each |
| Low-priority and design ideas | Stay in `docs/ideas/recovery-ritual-backlog.md`, linked from the project page |

Finished modules have no stages. When a task from the backlog is started, propose its four stages as sub-issues: `Etapa 1 · Spec`, `Etapa 2 · Plan y tareas`, `Etapa 3 · Construcción`, `Etapa 4 · Revisión`.

## Steps

1. **Read.** Load `docs/linear.json`, the documents in scope and the matching milestones and issues. With no argument, compare everything.
2. **Links.** Run `git fetch`. Link only documents, PRs and commits that are already in `origin/main`; say which are pending.
3. **Compare and update** only what differs: state, checkboxes and text.
4. **Verify.** Read the changed issues again. Report in a few lines what changed, what was left out and why.

## States

| In the repo | In Linear |
|---|---|
| Not started | Todo or Backlog, as it is |
| In progress | In Progress |
| Merged and deployed, nothing pending from the user | Done, with every step ticked |
| Merged, but the user still has to check it | In Progress |
| Closed because it was not needed | Canceled, steps not ticked |

## Issue text

First, with no heading, one or two sentences with the goal. Then two blocks; leave out empty sections and never mix what was planned with what happened.

**`## Plan`**: `> [!IMPORTANT]` **Necesita de ti** (only if the user has to act), `### Pasos` (checkboxes), `### Listo cuando`, `### Fuera` (only if useful), `### Documento`.

Then `---` and **`## Resultado`**, only when finished. Starts with "Terminado el YYYY-MM-DD.", then `### Qué quedó hecho` (up to 5), `### Decisiones` (up to 3), `### Cambios respecto al plan` (up to 3), `### Comprobado`, `### Sin verificar`, `### Documentos y PRs`.

- Summarize; do not paste. File names, types and test names stay in the repo.
- Links are complete: `{github}/blob/main/{path}` and `{github}/pull/{number}`.
- Milestone: one sentence with the goal ("Que..."), **Incluye** with up to three bullets, **Estado:** and **Documentos:** on one line.
- Assign every issue to the user.
- Any section with another heading, and all comments, belong to the user: keep them as they are.

## Limits

- **Never create issues without approval.** Show the list of titles first. After a yes, create them and add them to `docs/linear.json`.
- Real dates for work already finished can only be set through the Linear API, and only when the issue is created. The API needs a key from the user; ask for it.
- Never delete issues or add the `agent-lab` label.
- This repo is public: no personal data, health data or keys in `docs/linear.json`, nor in Linear.
- If Linear does not respond, say so and go on with the main work; the next run catches up.
