import assert from 'node:assert/strict'
import { extractInviteCode, buildInviteLink, formatInviteCode, isValidInviteCode, normalizeInviteCode } from '../src/lib/inviteCode.ts'

assert.equal(extractInviteCode('abcd 2345'), 'ABCD2345')
assert.equal(extractInviteCode('  ABCD-2345 '), 'ABCD2345')
assert.equal(extractInviteCode(buildInviteLink('ABCD2345')), 'ABCD2345')
assert.equal(extractInviteCode('exp://192.168.1.5:8081/--/parent-link?code=abcd2345'), 'ABCD2345')
assert.equal(extractInviteCode('ABCD234'), null)                          // 7 karakter
assert.equal(extractInviteCode('ABCD23450'), null)                        // 9 karakter
assert.equal(extractInviteCode('ABCD2I45'), null)                         // I alfabede yok
assert.equal(extractInviteCode('ABCD0345'), null)                         // 0 alfabede yok
assert.equal(extractInviteCode('https://example.com/?code=ABCD2345'), null) // başka sitenin QR’ı
assert.equal(extractInviteCode('etutly://parent-link'), null)             // kod yok
assert.equal(extractInviteCode('merhaba bu uzun bir metin ABCD2345'), null)
assert.equal(extractInviteCode(''), null)
assert.equal(formatInviteCode('ABCD2345'), 'ABCD 2345')
assert.ok(isValidInviteCode('ABCD2345')); assert.equal(normalizeInviteCode('ab-cd 23'), 'ABCD23')
console.log('inviteCode: tüm denetimler geçti')
