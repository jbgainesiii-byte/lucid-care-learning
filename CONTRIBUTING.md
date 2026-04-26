# Contributing content

This is the authoring guide. Every editable artifact (questions, scenarios, lessons, reference docs) lives in this repo as a single file. The repo is the database — there is no admin UI.

If you can edit a text file and run a git command, you can contribute.

---

## Before you start

Once per machine:

```bash
git clone <this repo>
cd lucid-care-learning
pnpm install
```

Each session:

```bash
git checkout -b add-charging-question-018      # branch per change
# edit your files
pnpm sync:content                              # validates everything
git add content/
git commit -m "Add question on V4 Supercharger speeds"
git push -u origin add-charging-question-018
```

Open a PR. Johnny reviews and merges. Netlify deploys within a couple of minutes.

---

## How to add a quiz question

1. Open the right file in `content/questions/` for the topic. If the topic file doesn't exist yet, copy `content/questions/charging.json` as a template.
2. Add a new entry to the `questions` array. Use the next available numeric id (e.g. `charging-003`).
3. Run `pnpm sync:content` — it will fail loudly if anything is wrong.

Template:

```json
{
  "id": "charging-003",
  "topic_slug": "charging",
  "question_text": "A 10-second-readable scenario or single question. Keep it specific.",
  "options": [
    "First option",
    "Second option",
    "Third option (correct)",
    "Fourth option"
  ],
  "correct_index": 2,
  "explanation": "Why the correct answer is correct, AND why the most plausible wrong answer is wrong. Two sentences max.",
  "difficulty": "standard",
  "skill_paths": ["charging-specialist"]
}
```

Field rules:

- `topic_slug` must be one of the six locked domains: `charging`, `models`, `dreamdrive`, `software`, `service`, `soft-skills`
- `correct_index` is 0-indexed and must point at a real option
- `difficulty` is `foundation`, `standard`, or `advanced`
- `skill_paths` is optional; leave as `[]` if it doesn't tie to a specific skill path

---

## How to write a scenario

Scenarios are branching customer interactions. Each one has an opening setup, a graph of nodes (each with the customer's message and 2–4 agent response options), and three possible end states (resolution, escalation, churn).

Create a new file in `content/scenarios/`. One scenario per file. Filename matches the `id`.

Skeleton:

```json
{
  "id": "supercharger-confusion",
  "topic_slug": "charging",
  "title": "First Tesla Supercharger session — slow speeds",
  "difficulty": "standard",
  "opening_setup": "A Gravity owner calls in. They just tried their first Supercharger session and only pulled ~50 kW. They're frustrated and quoting Tesla owners on a forum who say Lucid is 'crippled' on the network.",
  "starting_node_id": "open",
  "nodes": [
    {
      "id": "open",
      "customer_message": "I drove 200 miles to a Supercharger and got 50 kilowatts. That's worse than my old garage outlet. What is going on?",
      "agent_responses": [
        {
          "response_text": "That's frustrating. Can you tell me which Supercharger location you used? V3 stalls cap non-Tesla vehicles around 50 kW; V4 stalls deliver full speed.",
          "quality": "strong",
          "leads_to_node": "stall_check",
          "feedback": "Good — opens with empathy, gathers facts, frames the technical reason without blaming Tesla or Lucid."
        },
        {
          "response_text": "Tesla limits non-Tesla cars on purpose. There's not much we can do.",
          "quality": "poor",
          "leads_to_outcome": "churn",
          "feedback": "False and reinforces the customer's grievance. There IS a technical explanation and there ARE V4 stalls that work at full speed."
        }
      ]
    },
    {
      "id": "stall_check",
      "customer_message": "I'm not sure how to tell V3 from V4.",
      "agent_responses": [
        {
          "response_text": "V4 stalls have a longer cable, a slimmer dispenser, and credit-card readers built in. Tesla's site lets you filter by stall type. Want me to find a V4 location near you?",
          "quality": "strong",
          "leads_to_outcome": "resolution",
          "feedback": "Concrete, actionable, customer leaves with a path forward."
        }
      ]
    }
  ],
  "outcomes": {
    "resolution": "Customer understands the V3/V4 distinction, agrees to try a V4 location, ends the call calmer than they started.",
    "escalation": "Customer remains skeptical. Agent transfers to a charging specialist.",
    "churn": "Customer hangs up convinced Lucid is misleading them. Risk of social media post, public review, or trade-in inquiry."
  }
}
```

Authoring tips:

- **Ground every scenario in a real owner-forum quote or call note.** Don't invent customer voices. The opening setup should sound like the customer actually wrote it.
- **Vary response quality.** Each node needs at least one `strong`, one `acceptable`, and one `poor` option. Don't make the strong option obvious from the wording.
- **Branch deeply enough to matter.** 3–5 nodes is the sweet spot. A 1-node scenario is a quiz question in disguise.
- **Feedback is the teaching.** Every response's `feedback` field is what the agent reads after they pick. Make it specific — name the technique they used or missed.

The validator will fail if `leads_to_node` points to a non-existent node, or if a response specifies neither `leads_to_node` nor `leads_to_outcome`.

---

## How to write a foundation lesson

Foundation lessons are MDX files (markdown with embeddable React components). One file per lesson, in `content/lessons/`. Filename matches the `lesson_slug` in `content/config/onboarding-flow.json`.

Template:

```mdx
---
title: Charging foundations
topic_slug: charging
estimated_minutes: 35
prerequisites: []
last_reviewed: 2026-04-25
---

# Charging foundations

A short opening paragraph that names the goal of the lesson and the call types it prepares the agent for.

## Connector standards

Body content. Markdown. Tables, lists, links all work.

## Common errors

When you see a customer reporting X, the first three things to check are Y, Z, W.
```

Frontmatter rules:

- `topic_slug` must be one of the six domains
- `estimated_minutes` is realistic, not aspirational
- `last_reviewed` is `YYYY-MM-DD` — surface as a freshness indicator in the UI

---

## How to add a reference doc

Reference docs are search-and-skim, not read-cover-to-cover. They live in `content/reference/` as MDX files with the same frontmatter shape as foundation lessons.

Use them for things that should never be memorized: trim spec tables, charging compatibility matrices, current OTA versions, recall lookup tables.

Update `last_reviewed` whenever you re-confirm the facts. The UI flags stale references.

---

## The PR process

- One change per branch — easier to review, easier to revert
- Run `pnpm sync:content` and `pnpm test` before pushing
- Johnny reviews. Anyone with merge access can merge after approval.
- Don't merge your own PRs — second pair of eyes catches typos in customer-facing copy
