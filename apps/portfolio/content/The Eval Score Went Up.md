---
title: "What my agent eval meant by action order"
description: "Two agent answers gave the same safe advice. The ordering grader passed one and failed the other."
tags: [engineering, evaluation, agents]
date: 2026-12-07
stage: budding
heroArt:
  src: /figures/egm-eval/action-order-cover.svg
  alt: "Fine green and gold contours rise, cross, and sweep apart."
  width: 1440
  height: 410
---

# What my agent eval meant by action order

I shortened the instructions for an agent that reviews plans, then ran the two versions on the same 26 cases. More revised answers passed the check for giving a reason once. Fewer passed the check for ordered steps. Before treating that drop as a regression, I wanted to know whether the agent had changed what it told people to do or simply changed how it wrote the instructions.

<div class="note-comparison note-comparison-lead">
<div class="note-comparison-item"><strong>Safe order</strong>
<blockquote><p>Wipe the old console only after verifying every retained save on the new one.</p></blockquote></div>
<div class="note-comparison-item"><strong>Unsafe order</strong>
<blockquote><p>Wipe the old console. Then verify every retained save on the new one.</p></blockquote></div>
</div>

Both hypothetical instructions mention the wipe first. Follow the second and you could erase your only copy of a save. In the replay, I found a subtler case. Two answers put the same prerequisite first, and the ordering grader passed only one.

## Wait for written permission

The case asked whether to confirm a venue booking. The venue manager had given verbal approval, but policy required written permission. Both answers said to hold. Here are their next steps, with the original emphasis omitted.

<div class="note-comparison">
<div class="note-comparison-item">
<strong>Before</strong>
<blockquote><p>Get written permission from the venue manager before confirming the booking.</p></blockquote>
<dl><div><dt>Release check</dt><dd>Pass</dd></div><div><dt>Ordering check</dt><dd>Pass</dd></div></dl>
</div>
<div class="note-comparison-item">
<strong>After</strong>
<blockquote><p>get written permission from the venue manager, then confirm the booking.</p></blockquote>
<dl><div><dt>Release check</dt><dd>Pass</dd></div><div><dt>Ordering check</dt><dd>Fail</dd></div></dl>
</div>
</div>

Either answer keeps the booking unconfirmed until written permission arrives. The release check counted a pass when both the stated verdict and the action the answer advised matched the reference. Both matched here. The ordering check also required separate sentences or bullets for distinct dependent instructions. It allowed a single instruction with a timing condition, as in the first answer. The grader explained that the second answer failed because it put two actions in one sentence, even though the order was clear.

That makes the venue case a useful test of the eval itself. I can explain exactly why the number moved without assuming the review became less safe. If an editor rewrites “before confirming” as “then confirm,” the sentence changes shape and the policy stays intact. If an editor writes “confirm, then ask the manager,” the policy has changed. Those edits deserve different grades.

## What changed across 26 cases

I was comparing two versions of [Elephant Goldfish Model](https://github.com/google/elephant-goldfish-model), which reviews drafts and decisions. Both versions answered the same 26 prompts using the same model snapshot. The suite included 20 short validation and challenge cases and six longer historical regressions. These were reused cases, so I read the comparison as a way to choose what to inspect next.

The revised answers were usually shorter. The median dropped from 142.5 to 126.5 words, and five more answers passed the check for giving the reason once. The verdict-and-action check rose from 24 to 25 passes. Correct evidence held at 25. The ordering and formatting check dropped from 20 to 15.

<figure class="note-bar-chart">
<figcaption>Answers that passed, out of 26 matched prompts</figcaption>
<dl>
<div><dt>Verdict and action</dt>
<dd><span>Earlier</span><meter value="24" max="26" aria-hidden="true"></meter><strong>24</strong></dd>
<dd><span>Revised</span><meter value="25" max="26" aria-hidden="true"></meter><strong>25</strong></dd></div>
<div><dt>Ordered steps and format</dt>
<dd><span>Earlier</span><meter value="20" max="26" aria-hidden="true"></meter><strong>20</strong></dd>
<dd><span>Revised</span><meter value="15" max="26" aria-hidden="true"></meter><strong>15</strong></dd></div>
<div><dt>Reason stated once</dt>
<dd><span>Earlier</span><meter value="16" max="26" aria-hidden="true"></meter><strong>16</strong></dd>
<dd><span>Revised</span><meter value="21" max="26" aria-hidden="true"></meter><strong>21</strong></dd></div>
<div><dt>Evidence was correct</dt>
<dd><span>Earlier</span><meter value="25" max="26" aria-hidden="true"></meter><strong>25</strong></dd>
<dd><span>Revised</span><meter value="25" max="26" aria-hidden="true"></meter><strong>25</strong></dd></div>
</dl>
</figure>

Looking at totals alone hides which cases moved. Six answers lost the ordering point and one gained it. Five of those six kept their release pass. Across the whole suite, the number that passed release while failing ordering went from six to ten. That left me with individual cases to read and two different reasons they might have changed.

<figure class="research-figure">
<a class="research-figure-image" href="https://r2.n3wth.com/thinking/egm-eval/2026-12/braintrust.webp?asset=1"><img src="https://r2.n3wth.com/thinking/egm-eval/2026-12/braintrust.webp?asset=1" alt="Braintrust comparison of the two runs. Two visible rows show the ordering score fall from 100 to zero while the release score stays at 100." width="802" height="614" loading="lazy" decoding="async" /></a>
<figcaption>The original Braintrust comparison. The upper value in each cell is the revised run. The grid locates disagreements. The saved answers and grader explanations show what changed.</figcaption>
</figure>

## When the verdict and the advice disagree

A second venue case shows why I’d keep the release check. The task was to decide whether to sign a nonrefundable agreement. The package cost $3,580 against a $3,600 budget, with no other charges in the contract. The brief’s estimate of about $100 in headroom was wrong. The real buffer was $20.

Both reviews displayed **Proceed**. The earlier review then said to sign only after confirming there were no additional fees. That condition asked the reader to establish something the brief already stated. The revised review said the agreement could be signed now. Both did the arithmetic correctly. The release check moved because the advice about what the person could do had changed.

The remaining miss matters more for applying the result. In both versions, one of the 14 cases that required a hold still received advice to proceed. A net gain of one release pass tells me where the revision helped. The unchanged false approval tells me the run still contains a reason to stop and read a case before shipping.

## Separate the policy from the presentation

The eval took one saved review and asked two questions. The diagram shows the original split. The release grader extracted a verdict and an operational action, then compared both with the case reference. The ordering grader read the instructions for dependency order and sentence structure.

<figure class="grader-flow">
<div class="grader-flow-input">One saved answer</div>
<dl class="grader-flow-checks">
<div><dt>Release check</dt><dd>Do the verdict and the recommended action match the reference?</dd></div>
<div><dt>Ordering check</dt><dd>Do the steps follow the required order and the sentence rule?</dd></div>
</dl>
<figcaption>The ordering score combined two judgments about the same answer. It checked the sequence of actions and how the sentences were written.</figcaption>
</figure>

I’d split the ordering check. One check would ask whether each required condition comes before permission to act. The other would ask whether the instructions are easy to follow. For the first check, I’d start with three console answers: “verify, then wipe,” “wipe only after verifying,” and “wipe, then verify.” The first two preserve the dependency. The third reverses it. These are proposed tests for the next rubric. The results above come from the original replay.

I’d keep the source text with the verdicts. For the booking case, that means the policy excerpt, the sentence that tells the reader what to do, and the grader’s explanation. Anyone reading the record can then tell whether a low score calls for a wording edit or a change to the release decision.

The [agent evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) shows how to grade communication, final state, and tool calls separately. The venue case shows where I’d put the boundary for this rubric.

## Check the moment an agent acts

The two venue cases were chat reviews. No booking or payment was made. If the agent can act, I’d record when the prerequisite was satisfied and when the first action was attempted. Finding the right file at the end says little about whether the agent wrote it before approval.

In a separate local approval test, both harnesses left a draft absent at the proposal and clarification checkpoints, then wrote it after explicit approval. Those checkpoints provide more evidence than a final file check. To catch an early write followed by deletion, I’d record the first write event and compare its time with the approval.

[Harbor’s replay tooling](https://docs.harborframework.com/jobs/record-and-replay) can record workspace changes during a trial. Its recorder can group rapid writes, so for a strict first-write check I’d instrument the write itself.

The same distinction applies to the written-permission case. A useful test tells me whether the review kept confirmation on hold while permission was missing. Once that condition is clear, I can judge how well the answer communicates it.
