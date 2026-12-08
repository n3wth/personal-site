---
title: "The eval score went up. The action order got worse."
description: "What an Elephant Goldfish Model benchmark taught me about release checks, agent harnesses, and connecting Harbor to Braintrust."
tags: [engineering, evaluation, agents]
date: 2026-12-07
stage: budding
---

# The eval score went up. The action order got worse.

A plan can tell you to back up a console, check the saved games, wipe the old device, and send it back. It can include all four steps and still fail you if it puts the wipe before verification. An earlier Elephant Goldfish Model (EGM) review of a PS5 migration surfaced a version of this problem. The brief was ambiguous about when the old console could leave, and its checklist quietly narrowed from every save marked for retention to just the games currently being played.

[EGM](https://github.com/google/elephant-goldfish-model) puts a draft or decision through a separate review. I’ve been testing how well its variants handle blockers, support decisions with evidence, and sequence the actions that follow. In a 26-case chat eval, a readability revision raised the average score from 88.81% to 91.96%. The case diff gave me a different thing to fix.

<figure class="research-figure">
<a class="research-figure-image" href="/figures/egm-eval/readability-scores.svg"><img src="/figures/egm-eval/readability-scores.svg" alt="On 26 cases, release pass rose from 92.31% to 96.15%, blocker discipline from 76.92% to 92.31%, and giving the reason once from 61.54% to 80.77%. Action ordering fell from 76.92% to 57.69%." width="720" height="460" decoding="async" /></a>
<figcaption>Braintrust scorer averages for the same 26 cases. Action ordering fell by 19.23 percentage points.</figcaption>
</figure>

The revision handled blockers better and was more likely to give the reason once. Sentence clarity was already at 100%. The action-order scorer showed six cases getting worse and one getting better. I’d review the ordering misses before treating the higher release-pass score as a green light.

<figure class="research-figure">
<a class="research-figure-image" href="/figures/egm-eval/braintrust.webp"><img src="/figures/egm-eval/braintrust.webp" alt="Braintrust case diff. Several action-order cells show a current score of 0% above a previous score of 100%, while release-pass scores in those visible rows remain at 100%." width="802" height="614" loading="lazy" decoding="async" /></a>
<figcaption>Braintrust’s case diff. Each cell shows the current run above the previous run. In several rows, release pass stayed at 100% while action order fell to zero.</figcaption>
</figure>

## What I’d put in the next run

Evidence-first beat the released chat variant on replay and holdout. In a separate eight-case round, verify-and-act improved decision evidence from three cases out of eight to five. Both variants handled blockers correctly on all eight. I’d use evidence-first as the baseline and run verify-and-act against it on the same fresh cases. Giving a verdict and supplying the evidence required to support it are separate things to measure.

<figure class="research-figure">
<a class="research-figure-image" href="/figures/egm-eval/replay-and-holdout.svg"><img src="/figures/egm-eval/replay-and-holdout.svg" alt="On 14 replay cases, evidence-first averaged 87.76% against the released variant’s 69.39%. On eight holdout cases, evidence-first averaged 96.43% against 60.71%." width="720" height="288" loading="lazy" decoding="async" /></a>
<figcaption>Average scores within each Braintrust suite. Evidence-first led on both sets. The small samples make the size of the gains uncertain.</figcaption>
</figure>

Harbor’s paired EGM Lite runs gave me a counterexample. On a three-case confirmation set, both variants finished all three trials without errors and displayed a perfect decision score. The baseline took 2m 30s and cost about $0.02. The EGM variant took 3m and cost about $0.04. That fixture showed the workflow could run and left the quality question open.

## What the tools made visible

The most direct approval test checked state. In a local smoke test, both harnesses left the draft absent after proposal and clarification, then wrote it after explicit approval. Checking whether a file existed measured the boundary directly. The same snapshot recorded that only three of ten cloud model probes responded. I’d track availability separately from behavior on completed runs.

Harbor made individual trials inspectable. In the apartment-move fixture, I could see the agent read the EGM Lite skill and inspect the verifier’s fields for decision, evidence, input preservation, and next step. This trial passed every check, so it shows how the result was recorded. It comes from the plan-review fixture and does not explain a regression in the chat suite.

<figure class="research-figure">
<a class="research-figure-image" href="/figures/egm-eval/harbor.webp"><img src="/figures/egm-eval/harbor.webp" alt="Harbor verifier tab open to reward.json. The result records separate passing scores for the decision, its evidence, preservation of the input, and presence of a next step." width="1310" height="133" loading="lazy" decoding="async" /></a>
<figcaption>Harbor’s verifier output for one plan-review trial. The separate fields show what the verifier checked before it recorded the overall reward.</figcaption>
</figure>

Braintrust made it easier to scan changes across variants. The visible chat rows carried case IDs and scores, with blank output and expected fields. That was enough to spot the ordering failures. Explaining them calls for the matching chat trials and verifier evidence.

For the next import I’d keep the case ID, suite and scorer versions, attempt status, and a reference to the exact Harbor trial together. I’d also make action order a release check with its own result. That would let a reviewer go straight from an apparent improvement to the cases that could change the decision.

Further reading · [Harbor job and trial outputs](https://github.com/harbor-framework/docs/blob/main/quickstart.mdx) · [Braintrust experiment comparisons](https://www.braintrust.dev/foundations/comparing-experiments)
