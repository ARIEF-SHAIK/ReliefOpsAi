# Prompt Library — Prompt Wars

Use one prompt at a time. Replace bracketed placeholders. Avoid asking the agent to regenerate the whole project.

## 0 — Start tomorrow
Read `AGENTS.md`, `PROBLEM_STATEMENT.md`, `PRD.md`, and `PROJECT_STATUS.md`.
Understand that the official challenge may not be pasted yet. Do not invent it.
Tell me what files you found and wait for the exact problem statement.

## 1 — Analyze the challenge
Read the exact challenge in `PROBLEM_STATEMENT.md`.
Act as a hackathon product strategist and technical lead.
Extract: problem, target user, desired outcome, explicit constraints, judging
criteria, unknowns, and risks. Separate facts from assumptions.
Propose 2–3 solution directions, compare feasibility and impact, then recommend
one realistic MVP for the available time. Do not code yet. Update `PRD.md` and
`PROJECT_STATUS.md` with the analysis. Ask only essential clarification questions.

## 2 — Architecture and build plan
Using the approved PRD, propose the simplest suitable architecture and stack.
List pages, components, data model, API routes, environment variables, and
implementation order. Identify what can be completed without external credentials.
Keep the plan small enough for the remaining hackathon time. Do not code until
I approve the plan.

## 3 — Build the MVP
Implement the approved MVP in small vertical slices. First inspect the workspace.
Start with the main user journey, then add the next highest-priority feature.
Run the app and relevant checks after each slice. Do not add unapproved features.
Do not leave fake buttons. Update `PROJECT_STATUS.md` after each completed slice.
At the end, tell me how to run the app and what is still incomplete.

## 4 — Design improvement
Improve the existing UI without changing working business logic.
Use a distinctive visual direction appropriate to this product and its users.
Improve hierarchy, typography, spacing, responsive behavior, and states.
Keep all existing routes and interactions working. Make targeted edits only.
Run the app and report what changed.

## 5 — Add or verify AI feature
Inspect the current implementation and PRD. Implement the approved AI feature
using the configured provider only if credentials are available.
Use environment variables for secrets; update `.env.example`, never print or
commit secret values. Add input validation, loading, timeout/error handling,
and structured output validation. Test a real request if credentials exist.
If not, clearly report the missing setup and provide an explicitly labelled
demo fallback. Never describe a mock as live AI.

## 6 — Debug a specific issue
The issue is: [PASTE ERROR / OBSERVED BEHAVIOR]
Reproduce it first. Inspect the smallest relevant set of files. Explain the
root cause briefly, make the smallest safe fix, and run a regression check.
Do not rewrite unrelated code. Update `PROJECT_STATUS.md`.

## 7 — QA and security pass
Act as a strict QA engineer. Test the primary user journey, routes, forms,
buttons, loading/empty/error states, responsive layout, and API failure paths.
Check for exposed secrets, unsafe input handling, and misleading mock behavior.
Fix critical blockers first; do not introduce new features. Report verified
checks separately from checks you could not perform.

## 8 — Final demo preparation
Prepare a 2–3 minute demo script based only on working features.
Include: user problem, solution, live walkthrough, AI capability, impact,
limitations, and next steps. Give me a pre-demo checklist and exact run command.
Do not claim unimplemented features work.

## 9 — Context handoff / save progress
Update `PROJECT_STATUS.md` with current architecture, completed features,
important file paths, run/test commands, environment variable NAMES (never values),
known bugs, current blockers, and next 3 actions. Summarize what a fresh agent
session needs to know. Do not modify working code.
