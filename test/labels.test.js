// Pins the persisted-labels migration: legacy flat rules fold into model groups,
// grouped input stays grouped, and both shapes can be mixed while a profile moves over.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeLabels } from '../labels.js'

test('legacy flat rules fold into one group per target and keep their order', () => {
  const legacy = [
    { provider: 'scnet', badge: 'scnet', color: 'neutral' },
    { provider: 'scnet', badge: 'flash', model: 'm1', color: 'success' },
    { provider: 'scnet', badge: '1214', model: 'm1' },
    { provider: 'scnet', badge: 'pro', model: 'm2', color: 'warning' },
    { provider: 'scnet', badge: 'highspeed', model: 'm2', color: 'danger' },
    { provider: 'other', badge: 'x' },
  ]
  assert.deepEqual(normalizeLabels(legacy), [
    { provider: 'scnet', pills: [{ badge: 'scnet', color: 'neutral' }] },
    { provider: 'scnet', model: 'm1', pills: [{ badge: 'flash', color: 'success' }, { badge: '1214' }] },
    { provider: 'scnet', model: 'm2', pills: [{ badge: 'pro', color: 'warning' }, { badge: 'highspeed', color: 'danger' }] },
    { provider: 'other', pills: [{ badge: 'x' }] },
  ])
})

test('interleaved legacy rules append to the group already created for that target', () => {
  assert.deepEqual(normalizeLabels([
    { provider: 'p', badge: 'a' },
    { provider: 'p', model: 'm', badge: 'b' },
    { provider: 'p', badge: 'c' },
    { provider: 'p', model: 'm', badge: 'd' },
  ]), [
    { provider: 'p', pills: [{ badge: 'a' }, { badge: 'c' }] },
    { provider: 'p', model: 'm', pills: [{ badge: 'b' }, { badge: 'd' }] },
  ])
})

test('grouped input is idempotent and duplicate targets merge their pills', () => {
  const grouped = [
    { provider: 'p', pills: [{ badge: 'a', color: 'success' }] },
    { provider: 'p', model: 'm', name: 'M', pills: [{ badge: 'b' }] },
    { provider: 'p', pills: [{ badge: 'c' }] },
    { provider: 'p', model: 'm', name: 'M', pills: [{ badge: 'd', color: 'danger' }] },
  ]
  const once = normalizeLabels(grouped)
  assert.deepEqual(once, [
    { provider: 'p', pills: [{ badge: 'a', color: 'success' }, { badge: 'c' }] },
    { provider: 'p', model: 'm', name: 'M', pills: [{ badge: 'b' }, { badge: 'd', color: 'danger' }] },
  ])
  assert.deepEqual(normalizeLabels(once), once, 'normalizing a canonical value changes nothing')
})

test('legacy and grouped entries can be mixed, and empty targets or pills are dropped', () => {
  assert.deepEqual(normalizeLabels([
    { provider: 'p', badge: 'old' },
    { provider: 'p', pills: [{ badge: 'new' }, { badge: '' }, null] },
    { provider: 'p', model: 'empty', pills: [] },
    { provider: '', badge: 'no-provider' },
    null,
    { provider: 'q', model: '', name: '', pills: [{ badge: 'all', color: '' }] },
  ]), [
    { provider: 'p', pills: [{ badge: 'old' }, { badge: 'new' }] },
    { provider: 'q', pills: [{ badge: 'all' }] },
  ])
  assert.deepEqual(normalizeLabels(undefined), [])
  assert.deepEqual(normalizeLabels({}), [])
})
