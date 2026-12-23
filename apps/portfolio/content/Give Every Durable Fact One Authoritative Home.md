---
title: "Give every durable fact one authoritative home"
description: "When an agent copies the same durable fact into several writable stores, stale copies outlive corrections. Assign one canonical home per fact and keep everything else derived."
tags: [agent-memory, architecture, knowledge-management]
date: 2026-12-23
stage: budding
---

# Give every durable fact one authoritative home

Most agent memory bugs look like retrieval failures at first glance. The agent answered with an old billing email, an outdated owner, or a retired endpoint, so the instinct is to tune embeddings or rewrite the prompt. When I trace those errors back to storage, the problem is usually simpler: the same durable fact was written into three places, and the correction only reached one of them.

Once a fact lives in a chat summary, a vector store, and a structured profile, every store thinks it is writable. Updating the profile leaves the old phrasing inside the summary. Rewriting the summary leaves the old chunk inside the vector index. On the next run, retrieval scores the stale chunk higher than the new record because the old phrasing matches the user's wording more closely.

The fix is an authority rule before a retrieval rule. Give every durable fact one authoritative home, and restrict every other store to either a pointer or a read-only projection rebuilt from that home.

## Why copies outlive corrections

Updating a fact across long-running interactions is already hard even inside a single benchmark. [LongMemEval](https://arxiv.org/abs/2410.10813) breaks long-term memory into five core abilities: information extraction, multi-session reasoning, temporal reasoning, knowledge updates, and abstention, and divides system design into indexing, retrieval, and reading. When a system stores duplicate copies of the same fact, a knowledge update turns into a distributed write problem across stores that were never meant to coordinate.

Recent deletion research shows why coarse copies are especially brittle. [AgentForgetBench](https://arxiv.org/abs/2612.33038) models every deletion in a memory harness at one of three granularities: an object (one fact), an event (one message), or an association (a file or group). When a store bundles outdated and valid facts together, deleting the stale unit erases valid memory alongside it. The same benchmark reports that summary compaction causes retrieval loss that even lossless rewriting cannot fix, and that when a language model edits multi-fact entries in place, default prompts break down after three updates unless instructed to change only the modified fact.

Those two results point to the same architectural boundary. Narrative summaries and transcripts are poor homes for mutable facts because they bundle unrelated statements into one text block. If a fact can change over time, it needs an addressable record of its own.

## The four memory classes

Not every piece of state belongs in the same store. Mixing scratchpad notes, canonical facts, procedures, and historical logs inside one folder or one vector collection is how duplicates start. I split agent memory into four classes and assign one write path to each.

| Memory class | Authoritative home | Write rule | Other stores may hold | Update unit | Verification check |
| --- | --- | --- | --- | --- | --- |
| Working memory | Current session context or task scratchpad | Ephemeral; discard or promote at task end | Nothing durable | Single turn or task | Confirm no durable fact remains only in scratchpad |
| Durable facts | One addressable record (database row, key-value record, or canonical Markdown note) | Single writer or explicit update tool; supersede in place or mark prior version invalid | Pointer by ID or read-only derived index | One fact (object granularity) | Read back the record by ID after write |
| Procedures | Version-controlled files (repo docs, runbooks, skills) | Pull request or tracked commit | Indexed search projection rebuilt on commit | One file or section | Diff matches deployed commit SHA |
| Archives | Append-only logs, transcripts, and receipts | Write once; never edit in place | Citations and audit references | One event | Timestamp and source ID intact |

The rule is directional. Working memory can be promoted into a durable fact. Durable facts and procedures can be projected into search indexes. Archives record what happened and when, and never act as the live source of truth for current state.

## Replace copies with pointers and read-only views

Relational databases solved this pattern decades ago. In [PostgreSQL materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html), a view persists query results for fast reads, cannot be directly updated, and keeps its defining query so fresh data can be regenerated on refresh. The documentation notes the explicit tradeoff: reading the materialized view is faster than querying the base tables, and the data is not always current.

Agent memory needs the same separation between base tables and projections. A vector index, a knowledge graph cache, or a nightly briefing note is a materialized view. Nothing should patch a vector chunk directly when a fact changes. Edit the canonical record, then refresh or re-index the projection from the source.

When a prose document or procedure needs to reference a durable fact, store a pointer (a record ID, slug, or link) instead of pasting the value. The [W3C PROV data model](https://www.w3.org/TR/prov-dm/) gives clean vocabulary for this distinction: a derivation is a transformation or construction of a new entity from a pre-existing one, and a revision is a derivation where the new entity is a revised version of an original. Labeling a search chunk or summary as a derivation of a specific record ID makes staleness visible. You can tell which copy is downstream and discard it without guessing.

## Conflict resolution and a stale-duplicate test

Even with a clear home, stale copies still creep in through old logs and cached summaries. A simple precedence rule resolves read-time conflicts:

1. Trust the authoritative record for current state.
2. Treat any derived projection as stale if its source hash or timestamp lags the authoritative record.
3. Treat archive transcripts as historical evidence of what was believed at a past time, never as an override on current state.

Consider a hypothetical example. Suppose an agent tracks a team's escalation email in a canonical contacts table, while past meeting summaries live in a vector store. On Monday, the canonical record says `ops-old@example.com`, and three archived summaries mention the same address. On Tuesday, the team switches to `ops-new@example.com` and updates the canonical table, but nobody re-indexes the old summaries. If a Wednesday run queries the vector store first, three matching chunks outweigh one table row and the agent routes an alert to the retired address. If the system instead stores only the contact ID in the summaries and resolves the address from the canonical table at read time, the Wednesday run reads `ops-new@example.com` even before the search index refreshes.

To verify that a memory setup actually obeys its authority rule, run a small stale-duplicate test before tuning prompts:

1. Pick five mutable facts (an email address, a deployment owner, a spending cap, a preferred channel, and a retired tool).
2. Seed each fact into the authoritative store, one archive transcript, and one derived search index.
3. Update all five facts in the authoritative store only, leaving the archive untouched.
4. Query the agent for all five current values, then query for what one of the values was before the update.

A passing setup returns all five updated values for current-state questions and still answers the historical question from the archive without letting the archive overwrite current state.

## Limits

Single-home authority is clearest when one person or one coordinated system owns the facts and can route writes through one store. It breaks down in genuinely distributed or offline-first environments where multiple writers must accept updates without waiting for a central store; those systems need explicit merge rules or conflict-free data types rather than a single writer. It also fits settled operational facts better than exploratory thinking, where two notes may hold competing hypotheses on purpose until you decide which one is right. Finally, forcing a shared canonical schema across teams that disagree on definitions often fails socially before it fails technically. When ownership is still contested, keep the authority boundary small and explicit rather than pretending one table speaks for everyone.

Related: [[Keep your notes in the repo]] on separating source files from derived indexes, [[Audit Retrieval Before Trusting an Answer]] on isolating indexing and retrieval failures, and [[Atomic Notes]] on keeping one idea per addressable unit.
