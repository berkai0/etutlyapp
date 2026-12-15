import assert from 'node:assert/strict'
import { validateNewPassword, mapResetError, MIN_PASSWORD, MAX_PASSWORD } from '../src/lib/authErrors.ts'

assert.equal(validateNewPassword('yeniSifre123', 'yeniSifre123', 'a@b.co'), null)
assert.match(validateNewPassword('kisa', 'kisa'), new RegExp(`${MIN_PASSWORD}`))
assert.match(validateNewPassword('x'.repeat(MAX_PASSWORD + 1), 'x'.repeat(MAX_PASSWORD + 1)), /en fazla/)
assert.match(validateNewPassword('A@B.co1234', 'A@B.co1234', 'a@b.co1234'), /aynı olamaz/)
assert.match(validateNewPassword('yeniSifre123', 'yeniSifre124'), /uyuşmuyor/)
assert.equal(validateNewPassword('yeniSifre123', 'yeniSifre123', null), null)

assert.match(mapResetError({ code: 'same_password' }), /eskisiyle aynı/)
assert.match(mapResetError({ code: 'weak_password' }), /kolay tahmin/)
assert.match(mapResetError({ code: 'session_not_found' }), /süresi dolmuş/)
assert.match(mapResetError({ status: 429 }), /Çok fazla/)
assert.match(mapResetError(new TypeError('Network request failed')), /ulaşılamadı/)
assert.match(mapResetError(undefined), /değiştirilemedi/)
console.log('reset: tüm denetimler geçti')
