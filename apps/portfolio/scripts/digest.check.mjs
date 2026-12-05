import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildDigest, digestDate, readDigestFile } from './build-digest.mjs'
import { getPublishedNotes } from './notes/lib/content.ts'

const issue = `---
title: Week of November 30
date: 2026-11-30
slug: 2026-11-30
excerpt: A short week on X.
tags:
  - x
---

# Week of November 30

## Shipping

A note from the week. [Source](https://x.com/n3wth/status/1)
`

test('digest dates are Mondays', () => {
  assert.equal(digestDate('2026-11-30'), '2026-11-30')
  assert.equal(digestDate(new Date('2026-11-30T00:00:00Z')), '2026-11-30')
  assert.equal(digestDate('2026-12-01'), null)
  assert.equal(digestDate('2026-02-31'), null)
  assert.equal(digestDate('November 30, 2026'), null)
})

test('digest frontmatter must match the Monday file name', () => {
  const parsed = readDigestFile('2026-11-30.md', issue)
  assert.equal(parsed.slug, '2026-11-30')
  assert.equal(parsed.tags[0], 'x')
  assert.throws(() => readDigestFile('2026-12-01.md', issue.replaceAll('2026-11-30', '2026-12-01')), /Monday/)
  assert.throws(() => readDigestFile('2026-11-30.md', issue.replace('slug: 2026-11-30', 'slug: week')), /match the file name/)
  assert.throws(() => readDigestFile('2026-11-30.mdx', issue.replace('excerpt: A short week on X.\n', '')), /missing excerpt/)
})

test('the digest build writes newest issues first and skips the schema readme', async () => {
  const root = mkdtempSync(join(tmpdir(), 'portfolio-digest-'))
  const contentDir = join(root, 'content')
  const outputDir = join(root, 'public')
  mkdirSync(contentDir)
  writeFileSync(join(contentDir, 'README.md'), '# Schema\n')
  writeFileSync(join(contentDir, '2026-11-30.md'), issue)
  writeFileSync(join(contentDir, '2026-12-07.mdx'), issue.replaceAll('2026-11-30', '2026-12-07').replace('November 30', 'December 7'))
  const indexFile = join(root, 'digest-index.json')
  const index = await buildDigest({ contentDir, indexFile, outputDir })
  assert.deepEqual(index.map(entry => entry.slug), ['2026-12-07', '2026-11-30'])
  assert.equal('html' in index[0], false)
  const body = JSON.parse(readFileSync(join(outputDir, '2026-11-30.json'), 'utf8'))
  assert.equal(body.href, '/digest/2026-11-30')
  assert.match(body.html, /href="https:\/\/x.com\/n3wth\/status\/1"/)
  assert.match(body.html, /<h2[^>]*id="shipping"/)
  assert.doesNotMatch(body.html, /<h1/)
  const empty = await buildDigest({
    contentDir: join(root, 'absent'),
    indexFile: join(root, 'empty.json'),
    outputDir: join(root, 'empty-public'),
  })
  assert.deepEqual(empty, [])
  writeFileSync(join(contentDir, 'week.md'), issue)
  await assert.rejects(() => buildDigest({ contentDir, indexFile, outputDir }), /week\.md/)
  rmSync(root, { recursive: true, force: true })
})

test('garden notes do not publish the digest folder', () => {
  assert.equal(getPublishedNotes().some(note => note.filePath.startsWith('digest/')), false)
})
