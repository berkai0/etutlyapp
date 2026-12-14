import assert from 'node:assert/strict'
import { isValidEmail, mapAuthError, blockedMessage } from '../src/lib/authErrors.ts'
assert.ok(isValidEmail(' a@b.co ')); assert.ok(!isValidEmail('a@b')); assert.ok(!isValidEmail('a b@c.com'))
assert.match(mapAuthError({ code: 'invalid_credentials' }), /hatalı/)
assert.match(mapAuthError({ code: 'email_not_confirmed' }), /doğrulamadın/)
assert.match(mapAuthError({ status: 429 }), /Çok fazla/)
assert.match(mapAuthError(new TypeError('Network request failed')), /ulaşılamadı/)
assert.match(mapAuthError({ name: 'AuthRetryableFetchError', message: 'x' }), /ulaşılamadı/)
assert.match(mapAuthError(undefined), /yapılamadı/)
assert.match(blockedMessage('suspended'), /askıya/)
console.log('authErrors: tüm denetimler geçti')
