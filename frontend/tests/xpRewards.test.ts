import assert from 'node:assert/strict'
import test from 'node:test'
import { getServerXpReward, getSessionXpAward, SESSION_XP_REWARD } from '../src/xpRewards.ts'

test('uses the XP reward returned by the API', () => {
  assert.equal(getServerXpReward(25, 100, 125), 25)
  assert.equal(getServerXpReward(0, 100, 100), 0)
})

test('derives the server reward from the progress total when needed', () => {
  assert.equal(getServerXpReward(undefined, 100, 115), 15)
})

test('does not infer a server reward without a baseline or an XP increase', () => {
  assert.equal(getServerXpReward(undefined, undefined, 120), undefined)
  assert.equal(getServerXpReward(undefined, 120, 120), undefined)
  assert.equal(getServerXpReward(undefined, 120, 110), undefined)
})

test('adds the fixed local session reward to the saved session total', () => {
  assert.equal(SESSION_XP_REWARD, 10)
  assert.deepEqual(getSessionXpAward(0), { earned: 10, total: 10 })
  assert.deepEqual(getSessionXpAward(35), { earned: 10, total: 45 })
})
