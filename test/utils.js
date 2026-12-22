const { test } = require('node:test')
const assert = require('node:assert/strict')
const examples = require('./fixtures/examples')
const { deepMap } = require('../lib/deep-map')
const {
  asterisk,
  redactUrlPassword,
  redactMatchers,
  redactUrlHostnameMatcher,
  redactUrlSearchParamsMatcher,
  redactUrlMatcher,
  redactUrlPasswordMatcher,
  redactUrlReplacement,
} = require('../lib/utils')

test('utils', async t => {
  assert.deepStrictEqual(
    redactUrlPassword('hello'),
    'hello'
  )

  assert.deepStrictEqual(
    redactUrlPassword(examples.HTTP_URL_CORE.http_com_pass_path_6),
    `http://username:${asterisk()}@example.io/${examples.test6}`
  )

  assert.deepStrictEqual(
    redactUrlPassword(examples.HTTP_URL_CORE.http_com_up_same_6),
    `http://${examples.test6}:${asterisk()}@example.io`
  )

  assert.deepStrictEqual(redactUrlPassword(1), 1)

  assert.deepStrictEqual(redactMatchers((v) => {
    if (typeof v === 'string') {
      return v
    }
    return v.toString()
  })(1), '1')

  const sample = { a: { b: { c: 1 } } }
  assert.deepStrictEqual(deepMap(sample), sample)
  assert.deepStrictEqual(deepMap(sample, (v) => v), sample)
  assert.deepStrictEqual(deepMap(sample, (v) => v, ['$']), sample)
  assert.deepStrictEqual(deepMap(sample, (v) => v, ['$'], new Set()), sample)

  await t.test('deepMap error', async () => {
    const error = new Error('test')
    error.custom = 'custom'
    error.code = '1234'
    error.statusCode = 500
    const result = deepMap(error)
    assert.deepStrictEqual(result.err.errorType, 'Error')
    assert.deepStrictEqual(result.err.message, 'test')
    assert.deepStrictEqual(result.err.custom, undefined)
    assert.deepStrictEqual(result.err.code, '1234')
    assert.deepStrictEqual(result.err.statusCode, 500)
  })

  await t.test('deepMap error nested', async () => {
    const error = new Error('test')
    error.custom = 'custom'
    error.code = '1234'
    error.statusCode = 500
    const result = deepMap({ meow: error })
    assert.deepStrictEqual(result.meow.errorType, 'Error')
    assert.deepStrictEqual(result.meow.message, 'test')
    assert.deepStrictEqual(result.meow.custom, undefined)
    assert.deepStrictEqual(result.meow.code, '1234')
    assert.deepStrictEqual(result.meow.statusCode, 500)
  })

  await t.test('deepMap error nested rm key err', async () => {
    const error = new Error('test')
    error.custom = 'custom'
    error.code = '1234'
    error.statusCode = 500
    const result = deepMap({ err: error })
    assert.deepStrictEqual(result.err.errorType, 'Error')
    assert.deepStrictEqual(result.err.message, 'test')
    assert.deepStrictEqual(result.err.custom, undefined)
    assert.deepStrictEqual(result.err.code, '1234')
    assert.deepStrictEqual(result.err.statusCode, 500)
  })

  await t.test('deepMap error nested rm key error', async () => {
    const error = new Error('test')
    error.custom = 'custom'
    error.code = '1234'
    error.statusCode = 500
    const result = deepMap({ error })
    assert.deepStrictEqual(result.error.errorType, 'Error')
    assert.deepStrictEqual(result.error.message, 'test')
    assert.deepStrictEqual(result.error.custom, undefined)
    assert.deepStrictEqual(result.error.code, '1234')
    assert.deepStrictEqual(result.error.statusCode, 500)
  })

  await t.test('deepMap error collision', async () => {
    const result = deepMap({ error: new Error('test'), err: new Error('test 2') })
    assert.deepStrictEqual(result.error.errorType, 'Error')
    assert.deepStrictEqual(result.error.message, 'test')
    assert.deepStrictEqual(result.error.custom, undefined)

    assert.deepStrictEqual(result.err.errorType, 'Error')
    assert.deepStrictEqual(result.err.message, 'test 2')
    assert.deepStrictEqual(result.err.custom, undefined)
  })

  assert.deepStrictEqual(deepMap(Buffer.from('hello')), '[unable to log instanceof buffer]')

  await t.test('error with buffer', async () => {
    const buffer = Buffer.from('hello')
    const error = new Error('meow')
    error.buffer = buffer
    const result = deepMap(error)
    assert.deepStrictEqual(result.err.errorType, 'Error')
    assert.deepStrictEqual(result.err.message, 'meow')
    assert.deepStrictEqual(result.err.buffer, undefined)
  })

  assert.deepStrictEqual(deepMap(new TextEncoder().encode('hello')), '[unable to log instanceof Uint8Array]')

  const redactUrl = redactMatchers(
    redactUrlMatcher(
      redactUrlHostnameMatcher({ hostname: 'example.com', replacement: 'example.net' }),
      redactUrlSearchParamsMatcher({ param: 'warthog', replacement: '[REDACTED]' })
    )
  )

  assert.deepStrictEqual(
    redactUrl('http://example.com/?warthog=123&giraffe=456'),
    'http://example.net/?warthog=[REDACTED]&giraffe=456'
  )

  const emptyRedactUrl = redactMatchers(
    redactUrlMatcher(
      redactUrlHostnameMatcher(),
      redactUrlSearchParamsMatcher()
    )
  )

  assert.deepStrictEqual(
    emptyRedactUrl('http://example.com/?warthog=123&giraffe=456'),
    'http://example.com/?warthog=123&giraffe=456'
  )

  /**
   * This test is to show that only redactMatchers with a nested redactUrlMatcher
   * will capture multiple URLs in a string and none of the other permutations do.
   * All other permutations break when the entered string isn't exactly a URL. The
   * CLI support matching without urls as exact strings without using a regex
   * first to find them within a string.
   */

  const a = redactMatchers(redactUrlMatcher(redactUrlPasswordMatcher()))
  const b = redactUrlReplacement(redactUrlPasswordMatcher())
  const c = redactMatchers(redactUrlPasswordMatcher())
  const d = redactUrlPassword

  const arg = 'https://user:pass@example.com'
  assert.deepStrictEqual(
    [a(arg), b(arg), c(arg), d(arg)],
    [
      'https://user:********@example.com',
      'https://user:********@example.com',
      'https://user:********@example.com',
      'https://user:********@example.com',
    ]
  )

  assert.deepStrictEqual(
    [a(`${arg} ${arg}`), b(`${arg} ${arg}`), c(`${arg} ${arg}`), d(`${arg} ${arg}`)],
    [
      'https://user:********@example.com https://user:********@example.com',
      'https://user:pass@example.com https://user:pass@example.com',
      'https://user:pass@example.com https://user:pass@example.com',
      'https://user:pass@example.com https://user:pass@example.com',
    ]
  )
})
