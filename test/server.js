const { test } = require('node:test')
const assert = require('node:assert/strict')
const { serializeError } = require('../lib/error')
const { redact, redactError, redactThrow } = require('../lib/server')
const matchers = require('../lib/matchers')
const examples = require('./fixtures/examples')

test('redact', async t => {
  await t.test('error has npm secret in message', async () => {
    const error = new Error(`message contains npm secret: ${examples.NPM_SECRET.npm_36}`)
    assert.deepStrictEqual(error.message, `message contains npm secret: ${examples.NPM_SECRET.npm_36}`)
    const output = redact({ error })
    assert.deepStrictEqual(output, {
      error: {
        errorType: 'Error',
        message: `message contains npm secret: ${matchers.NPM_SECRET.replacement}`,
        stack: error.stack.replace(examples.NPM_SECRET.npm_36, matchers.NPM_SECRET.replacement),
      },
    })
  })
  await t.test('error has npm secret in statusCode', async () => {
    const x = new Error(`message`)
    const error = Object.assign(x, { statusCode: examples.NPM_SECRET.npm_36 })
    const output = redact({ error })
    assert.deepStrictEqual(output, {
      error: {
        errorType: 'Error',
        message: `message`,
        stack: error.stack,
        statusCode: matchers.NPM_SECRET.replacement,
      },
    })
  })
})

class CustomError extends Error {
  constructor (message, data) {
    super(message)
    this.sensitive = data
  }
}

test('redactError', async t => {
  await t.test('native error', async () => {
    const badError = new Error('hello world')
    Object.assign(badError, {
      sensitive: 'sensitive data',
    })
    const goodError = redactError(badError)

    assert.deepStrictEqual(badError.sensitive, 'sensitive data', 'should have sensitive field')
    assert.deepStrictEqual(goodError.sensitive, undefined, 'should not have sensitive field')
  })
  await t.test('custom error', async () => {
    const badError = new CustomError('hello world', 'sensitive data')
    const goodError = redactError(badError)

    assert.deepStrictEqual(badError.sensitive, 'sensitive data', 'should have sensitive field')
    assert.deepStrictEqual(goodError.sensitive, undefined, 'should not have sensitive field')
  })

  await t.test('error w/ sensitive status', async () => {
    const badError = new Error('hello world')
    badError.status = examples.NPM_SECRET.npm_36
    const goodError = redactError(badError)
    assert.deepStrictEqual(badError.status, examples.NPM_SECRET.npm_36, 'should not have sensitive field')
    assert.deepStrictEqual(goodError.statusCode, matchers.NPM_SECRET.replacement, 'should not have sensitive field')
  })

  await t.test('redacts sensitive error.message', async () => {
    const badError = new Error(`npm token: ${examples.NPM_SECRET.npm_36}`)
    const goodError = redactError(badError)

    assert.deepStrictEqual(badError.message, `npm token: ${examples.NPM_SECRET.npm_36}`, 'should have message')
    assert.deepStrictEqual(goodError.message, `npm token: ${matchers.NPM_SECRET.replacement}`, 'should have message')
  })
})

test('redactThrow', async t => {
  await t.test('successfully throws error', async () => {
    const badError = new CustomError('hello world', 'sensitive data')
    assert.deepStrictEqual(badError.sensitive, 'sensitive data', 'should have sensitive field')

    const handler = async () => {
      throw badError
    }
    const safeHandler = redactThrow(handler)

    await assert.rejects(safeHandler, error => {
      assert.strictEqual(error.sensitive, undefined, 'should not have sensitive field')
      return true
    })
  })

  await t.test('invalid argument not function', async () => {
    assert.throws(() => {
      redactThrow('hello world')
    }, { message: 'redactThrow expects a function' }, 'should throw with correct message')
  })

  await t.test('ensures args are passed down', async () => {
    const handler = async (a, b, c) => {
      if (a !== 1) {
        throw new Error('a is not 1')
      }
      if (b !== 2) {
        throw new Error('b is not 2')
      }
      if (c !== 3) {
        throw new Error('c is not 3')
      }
      return a + b + c
    }
    const safeHandler = redactThrow(handler)
    const result = await safeHandler(1, 2, 3)
    assert.deepStrictEqual(result, 6, 'should return correct')
  })
})

test('serialize a redactError', async () => {
  const badError = new CustomError('hello world', 'sensitive data')
  const goodError = redactError(badError)
  const serialized = serializeError(goodError)
  assert.deepStrictEqual(serialized.errorType, 'CustomError', 'should serialize error')
  assert.deepStrictEqual(serialized.message, 'hello world', 'should serialize message')
  assert.deepStrictEqual(serialized.stack, badError.stack, 'should serialize stack')
  assert.deepStrictEqual(goodError.stack, badError.stack, 'should serialize stack')
  assert.deepStrictEqual(serialized.sensitive, undefined, 'should not serialize sensitive data')
})

test('readcts header.cookie', async () => {
  const input = {
    headers: {
      cookie: examples.COOKIE,
    },
  }
  const output = redact(input)
  assert.deepStrictEqual(output, {
    headers: {
      cookie: matchers.DEEP_HEADER_COOKIE.replacement,
    },
  })
})
