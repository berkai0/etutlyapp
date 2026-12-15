import assert from 'node:assert/strict'
import { primaryRole, homeFor, pathFor, ROLE_PRIORITY } from '../src/lib/destinations.ts'
import { stringParams } from '../src/lib/urlParams.ts'

// rol önceliği
assert.equal(primaryRole([]), null)                                   // rol yok → onboarding
assert.equal(primaryRole(['student']), 'student')
assert.equal(primaryRole(['parent']), 'parent')
assert.equal(primaryRole(['teacher']), 'teacher')
assert.equal(primaryRole(['teacher', 'student']), 'student')           // öğrenci her zaman öne geçer (önceki davranış)
assert.equal(primaryRole(['teacher', 'parent']), 'parent')
assert.equal(primaryRole(['admin']), 'student')                        // mobilin tanımadığı roller: önceki davranış (öğrenci akışı)
assert.equal(primaryRole(['moderator', 'teacher']), 'teacher')
assert.deepEqual([...ROLE_PRIORITY], ['student', 'parent', 'teacher'])

assert.equal(homeFor('student'), 'home_student')
assert.equal(homeFor('parent'), 'home_parent')
assert.equal(homeFor('teacher'), 'home_teacher')

// her durumun rotası var ve birbirinden farklı (korumalı gruplar çakışmasın)
const statuses = ['signed_out', 'reset', 'onboarding', 'consent_pending', 'parent_link', 'parent_approve', 'home_student', 'home_parent', 'home_teacher']
const paths = statuses.map(pathFor)
assert.equal(new Set(paths).size, statuses.length)
assert.ok(paths.every((p) => p.startsWith('/') && p !== '/'))
assert.equal(pathFor('loading'), '/')
assert.equal(pathFor('home_teacher'), '/teacher')

// rota parametreleri
assert.deepEqual(stringParams({ code: 'abc', error: undefined }), { code: 'abc' })
assert.deepEqual(stringParams({ code: ['x', 'y'] }), { code: 'x' })
console.log('destinations: tüm denetimler geçti')
