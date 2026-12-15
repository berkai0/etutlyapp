import assert from 'node:assert/strict'
import { parseBirthDate, calcAge, ageBand, checkAge, toIsoDate } from '../src/lib/ageRules.ts'

const today = new Date(2026, 11, 14) // 14 Aralık 2026
assert.equal(parseBirthDate('31', '2', '2010', today), null)          // 31 Şubat yok
assert.equal(parseBirthDate('1', '1', '2027', today), null)           // gelecek
assert.equal(parseBirthDate('1', '1', '1900', today), null)           // 100 yıldan eski
assert.equal(parseBirthDate('aa', '1', '2010', today), null)
assert.equal(parseBirthDate('1', '1', '10', today), null)             // 4 haneli yıl şart
assert.equal(toIsoDate(parseBirthDate('5', '3', '2012', today)), '2012-03-05')

// doğum günü gelmeden yaş artmaz
assert.equal(calcAge(new Date(2008, 11, 14), today), 18)   // bugün 18 oldu
assert.equal(calcAge(new Date(2008, 11, 15), today), 17)   // yarın 18 olacak
assert.equal(calcAge(new Date(2024, 1, 29), new Date(2025, 1, 28)), 0) // 29 Şubat: artık olmayan yılda 1 Mart’ta
assert.equal(calcAge(new Date(2024, 1, 29), new Date(2025, 2, 1)), 1)

assert.equal(ageBand(10), 'age_10_13'); assert.equal(ageBand(13), 'age_10_13')
assert.equal(ageBand(14), 'age_14_17'); assert.equal(ageBand(17), 'age_14_17')
assert.equal(ageBand(18), 'age_18_plus')

const b = (y, m, d) => new Date(y, m - 1, d)
assert.deepEqual(checkAge('student', b(2018, 1, 1), today), { ok: false, reason: 'too_young' })       // 8 yaş
assert.deepEqual(checkAge('parent', b(2010, 1, 1), today), { ok: false, reason: 'adult_required' })   // 16 yaşında veli olmaz
assert.deepEqual(checkAge('student', b(2012, 1, 1), today), { ok: true, age: 14, band: 'age_14_17', needsParent: true })
assert.deepEqual(checkAge('student', b(2000, 1, 1), today), { ok: true, age: 26, band: 'age_18_plus', needsParent: false })
assert.deepEqual(checkAge('parent', b(1985, 6, 1), today), { ok: true, age: 41, band: 'age_18_plus', needsParent: false })
console.log('ageRules: tüm denetimler geçti')

// öğretmen: veli gibi reşit olmak zorunda, veli onayı gerekmez
assert.deepEqual(checkAge('teacher', b(2010, 1, 1), today), { ok: false, reason: 'adult_required' })   // 16 yaşında öğretmen olmaz
assert.deepEqual(checkAge('teacher', b(2018, 1, 1), today), { ok: false, reason: 'too_young' })
assert.deepEqual(checkAge('teacher', b(1990, 6, 1), today), { ok: true, age: 36, band: 'age_18_plus', needsParent: false })
assert.deepEqual(checkAge('teacher', b(2008, 12, 14), today), { ok: true, age: 18, band: 'age_18_plus', needsParent: false }) // bugün 18 oldu
console.log('ageRules (öğretmen): tüm denetimler geçti')
