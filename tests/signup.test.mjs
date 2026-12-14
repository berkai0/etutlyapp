import assert from 'node:assert/strict'
import { validateSignUp, mapSignUpError, EMAIL_TAKEN } from '../src/lib/authErrors.ts'
import { describeFamilyError, FamilyError } from '../src/lib/familyErrors.ts'

const ok = { name: 'Ayşe Yılmaz', email: 'ayse@example.com', password: 'sifre1234', accepted: true }
assert.equal(validateSignUp(ok), null)
assert.match(validateSignUp({ ...ok, name: 'A' }), /Adını/)
assert.match(validateSignUp({ ...ok, email: 'x' }), /e-posta/)
assert.match(validateSignUp({ ...ok, password: '1234567' }), /en az 8/)
assert.match(validateSignUp({ ...ok, password: 'AYSE@example.com', email: 'ayse@example.com' }), /aynı/)
assert.match(validateSignUp({ ...ok, accepted: false }), /kabul/)

assert.equal(mapSignUpError({ code: 'user_already_exists' }), EMAIL_TAKEN)
assert.equal(mapSignUpError({ message: 'User already registered' }), EMAIL_TAKEN)
assert.match(mapSignUpError({ code: 'weak_password' }), /kolay tahmin/)
assert.match(mapSignUpError({ status: 429 }), /Çok fazla/)
assert.match(mapSignUpError(undefined), /Kayıt tamamlanamadı/)

assert.match(describeFamilyError(new FamilyError('invalid_or_expired_invite')), /süresi dolmuş/)
assert.match(describeFamilyError(new FamilyError('too_many_attempts')), /15 dakika/)
assert.match(describeFamilyError({ message: 'too_young' }), /10 yaş/)
assert.match(describeFamilyError({ message: 'adult_required' }), /18/)
assert.match(describeFamilyError(new TypeError('Network request failed')), /Sunucuya/)
assert.match(describeFamilyError(null), /sorun/)
console.log('signup/family: tüm denetimler geçti')
