---
title: "What my agent eval meant by action order"
description: "Two agent answers gave the same safe advice. The ordering grader passed one and failed the other."
tags: [engineering, evaluation, agents]
date: 2026-12-07
stage: budding
---

# What my agent eval meant by action order

<div class="note-comparison">
<blockquote><p>Wipe the old console only after verifying every retained save on the new one.</p></blockquote>
<blockquote><p>Wipe the old console. Then verify every retained save on the new one.</p></blockquote>
</div>

Both instructions mention the wipe first. Follow the second and you could erase your only copy of a save. Those are illustrative examples. In a real eval case, I found a subtler problem. Two answers preserved the same prerequisite, and the ordering grader passed only one.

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

## What the score counted

I was comparing two versions of [Elephant Goldfish Model](https://github.com/google/elephant-goldfish-model), which reviews drafts and decisions. Across 26 matched chat cases, the release check rose from 24 passes to 25. The ordering check fell from 20 to 15. I matched the saved answers and grader outputs by case. Six earlier answers passed release and failed ordering. Ten revised answers did.

<figure class="research-figure">
<a class="research-figure-image" href="/figures/egm-eval/readability-scores.svg"><img src="/figures/egm-eval/readability-scores.svg" alt="On 26 cases, release pass rose from 92.31% to 96.15%, blocker discipline from 76.92% to 92.31%, and giving the reason once from 61.54% to 80.77%. Action ordering fell from 76.92% to 57.69%." width="720" height="460" decoding="async" /></a>
<figcaption>The ordering score combined execution order with a rule about how to format the steps.</figcaption>
</figure>

The venue case explains one of the six drops in ordering score. The grader applied its rubric as written. I had read the metric name as a claim about when the agent told the user to act. In this case, the number fell because the agent changed how it wrote the instruction.

I’d give those judgments separate fields. In the console example, the first field would ask whether verification has to finish before the wipe. The second would ask whether each step is easy to follow. For an agent that can perform the wipe itself, I’d record when verification succeeded and when the first wipe was attempted. A final check of the device would come too late to tell which happened first.

When a score changes, I want the disputed sentence beside the rule that flagged it. In the venue case, that tells me exactly what a release decision needs to preserve. Written permission still has to come first, however many sentences it takes to say so.
