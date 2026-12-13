'use strict'

const schemas = require('../lib')
const Ajv = require('ajv')
const tap = require('tap')

tap.test('har-schema', (assert) => {
  const ajv = new Ajv()
  const keys = Object.keys(schemas)

  assert.plan(keys.length * 2)

  keys.forEach((key) => assert.doesNotThrow(() => ajv.addSchema(schemas[key])))
  keys.forEach((key) => assert.type(ajv.compile(schemas[key]), 'function'))
})

tap.test('cache and timing constraints', (assert) => {
  const ajv = new Ajv()
  Object.keys(schemas).forEach((key) => ajv.addSchema(schemas[key]))
  const timings = { send: 0, wait: 0.25, receive: 0 }

  assert.ok(ajv.validate('cache.json#', {}))
  assert.ok(ajv.validate('timings.json#', timings))
  for (const value of [null, false, []]) {
    assert.notOk(ajv.validate('cache.json#', value))
    assert.notOk(ajv.validate('timings.json#', value))
  }
  for (const field of ['send', 'wait', 'receive']) {
    assert.notOk(ajv.validate('timings.json#', Object.assign({}, timings, { [field]: -1 })), field)
  }
  for (const field of ['blocked', 'dns', 'connect', 'ssl']) {
    for (const value of [-1, 0, 0.25, -0.5, -2]) {
      const valid = ajv.validate('timings.json#', Object.assign({}, timings, { [field]: value }))
      assert.equal(valid, value === -1 || value >= 0, field + ' = ' + value)
    }
  }
  for (const field of ['onContentLoad', 'onLoad']) {
    for (const value of [-1, 0, 0.25, -0.5, -2]) {
      assert.equal(ajv.validate('pageTimings.json#', { [field]: value }), value === -1 || value >= 0, field + ' = ' + value)
    }
  }
  const elapsed = ajv.compile(schemas.entry.properties.time)
  assert.ok(elapsed(0))
  assert.ok(elapsed(0.25))
  assert.notOk(elapsed(-1))
  assert.end()
})
