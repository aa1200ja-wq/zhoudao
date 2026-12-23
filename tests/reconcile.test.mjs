import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reconcile } from '../src/cloud/reconcile.js'

const known = { hash: 'base', revision: 1 }
const remote = { revision: 1 }
test('new local row uploads', () => assert.equal(reconcile({ local: 'new', localMissing: false }), 'push'))
test('new device pulls cloud-only row', () => assert.equal(reconcile({ localMissing: true, remote }), 'pull'))
test('same payload is accepted', () => assert.equal(reconcile({ local: 'base', remote, equal: true }), 'accept'))
test('local change uploads', () => assert.equal(reconcile({ local: 'edit', remote, base: known }), 'push'))
test('remote change downloads', () => assert.equal(reconcile({ local: 'base', remote: { revision: 2 }, base: known }), 'pull'))
test('concurrent modifications do not overwrite', () => assert.equal(reconcile({ local: 'edit', remote: { revision: 2 }, base: known }), 'conflict'))
test('different first sync versions conflict', () => assert.equal(reconcile({ local: 'edit', remote }), 'conflict'))
test('deletion uploads tombstone', () => assert.equal(reconcile({ local: 'null-hash', localMissing: true, remote, base: known }), 'push'))
test('manual conflict resolution is explicit', () => assert.equal(reconcile({ local: 'edit', remote, base: known, choice: 'cloud' }), 'pull'))
