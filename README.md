# CognitivePrep — Switch Challenge & Inductive Logical Thinking Platform

A placement-oriented cognitive assessment practice application built with React, Vite, pure ES6+ JavaScript, original SVG geometric symbols, and Local Storage persistence.

## Included Assessments

### 1. Switch Challenge
Four distinct geometric symbols pass sequentially through one or more 4-digit permutation switches (`1–4`). Deduce the missing switch code or Level 5 execution-order pair across five levels:
- **Level 1 — Easy:** Single Switch (Direct numbering)
- **Level 2 — Medium:** Reverse Double Switch (Reverse positioning)
- **Level 3 — Hard:** Forward Triple Switch (Forward positioning)
- **Level 4 — Advanced:** Reverse Triple Switch (Reverse positioning)
- **Level 5 — Expert:** Double Unknown Switch Combination

### 2. Inductive Logical Thinking Challenge
Analyze two 3×3 reference matrices to uncover their shared rule, then select the **two** matching 3×3 candidate matrices out of four using two strict difficulty tiers:
- **Level 1 — Easy (Approach 1: Positional Similarity):** Compares normalized equality relationships across Rows, Columns, Corners, Main Diagonal, and Anti-Diagonal, using an independent solver to guarantee zero competing positional rules or conflicting frequency pairs.
- **Level 2 — Hard (Approach 2: Frequency of Geometric Shapes):** Compares sorted symbol frequency distributions across the six valid 9-cell configurations (`[1,1,1,6]`, `[1,1,2,5]`, `[1,1,3,4]`, `[1,2,2,4]`, `[2,2,2,3]`, `[1,1,7]`), while keeping `[1,1,1,7]` disabled (sums to 10). Enforces that no supported Approach 1 positional rule uniquely solves any Hard puzzle.

> **Note on Ambiguity Validation:** Automated ambiguity detection checks every puzzle independently against the supported positional and frequency rule vocabulary. Arbitrary human-invented rules outside the supported vocabulary cannot be exhaustively ruled out.

## Features

- **Practice Modes:** Manual selection across Levels 1–5, optional per-question countdown timer, instant feedback, interactive explanations (animated Switch flow & highlighted Inductive matrices / frequency tables), and keyboard shortcuts (`A–C` for Switch; `A–D` + `Enter` + `N` for Inductive).
- **Assessment Modes:** Continuous wall-clock countdown (9-minute default, configurable), automatic difficulty progression (3 consecutive full-correct answers default, configurable), zero hints, automatic next-question advance, and automatic submission on expiration.
- **Separated Analytics & Persistence:** Independent Local Storage history and personal bests for Switch Challenge and Inductive Challenge, including full/partial accuracy, positional vs. frequency accuracy, rule-category breakdowns, and response-time metrics.
- **Light & Dark Themes:** Follows system color scheme by default with an instant cross-tab persistent toggle and high-contrast symbol tokens.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
```
