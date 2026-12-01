import { classroomTake } from './classroom.mjs'
import assert from 'node:assert/strict'
import { crossed, evaluate, models } from './math.mjs'
import { filmState } from './cinema.mjs'

const actual = (model, x) => {
  const { y, slope, second } = evaluate(model, x)
  return [y, slope, second]
}
assert.deepEqual(actual(models.example, 1), [5, 0, -6])
assert.deepEqual(actual(models.example, 1.5), [4.375, -2.25, -3])
assert.deepEqual(actual(models.example, 2), [3, -3, 0])
assert.deepEqual(actual(models.example, 2.5), [1.625, -2.25, 3])
assert.deepEqual(actual(models.example, 3), [1, 0, 6])
for (const x of [0, 2, 3]) assert.equal(3 - 3 * (x - 2), -3 * x + 9)
assert(evaluate(models.example, .5).slope > 0)
assert(evaluate(models.example, 1.5).slope < 0)
assert(evaluate(models.example, 2.5).slope < 0)
assert(evaluate(models.example, 3.5).slope > 0)

for (const model of Object.values(models)) {
  for (const root of model.roots) {
    const before = evaluate(model, root - .01)
    const after = evaluate(model, root + .01)
    const isInflection = model.turns.includes(root)
    assert(model.functions[2](root) === 0)
    assert.equal(before.second * after.second < 0, isInflection)
    assert.equal(crossed(model, before.x, after.x), isInflection ? root : undefined)
    assert.equal(crossed(model, after.x, before.x), isInflection ? root : undefined)
    assert.equal(crossed(model, root, root), undefined)
    assert.equal(crossed(model, root, after.x), undefined)
  }
}

assert.equal(models.p1.functions[0](1), -2)
assert(models.p2.functions[0](0) === 0)
assert.equal(models.p2.functions[0](2), -16)
assert(Math.abs(models.p3.functions[0](-2) + 2 / Math.E ** 2) < 1e-13)
assert.equal(filmState('lesson', 8.5).x, 2)
assert.equal(filmState('lesson', 28).x, 2)

// Each explanation in the classroom edition has its own visual sequence.
assert.deepEqual([16,28,38,48,58,68,77,84].map(t=>filmState('lesson',t).world),
  ['gyroscope','slopes','terms','layers','signChart','inflection','coordinates','bridge'])

for (const [edition, instant, end] of [['lesson', 68, 90], ['reel', 19.1, 30]]) {
  const before = filmState(edition, instant - .5)
  const at = filmState(edition, instant)
  const after = filmState(edition, instant + .5)
  assert.equal(at.x, 2)
  assert(at.shock > 0)
  assert(evaluate(before.model, before.x).angularRate < 0)
  assert(evaluate(after.model, after.x).angularRate > 0)
  const opening=filmState(edition,0)
  const start=classroomTake(opening)
  const middle=classroomTake(filmState(edition,opening.end/2))
  const transition=classroomTake(filmState(edition,opening.end-.037))
  const returnState=filmState(edition,end-3)
  const returning=classroomTake(returnState)
  assert.equal(returnState.world,'classroom')
  assert(start.index < middle.index && middle.index < transition.index)
  assert.equal(start.chalk,0)
  assert(transition.bridge>.9)
  assert.equal(start.index,returning.index)
  assert.equal(returning.chalk,0)
  assert(classroomTake(filmState(edition,end-.05)).index>returning.index)
}
console.log('Mathematics and timelines verified.')
