const { serializeError } = require('../lib/error')
const { test } = require('node:test')
const assert = require('node:assert/strict')

class CustomError extends Error {
  constructor (message, data) {
    super(message)
    this.sensitive = data
  }
}

class NoMessageNoStackError extends Error {
  constructor (message) {
    super(message)
    delete this.message
    delete this.stack
  }
}

test('serializeError', async t => {
  await t.test('native error', async () => {
    const exampleError = new Error('hello world')

    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'Error',
        message: 'hello world',
        stack: exampleError.stack,
      },
      'should serialize error'
    )
  })

  await t.test('attached error (status not statusCode)', async () => {
    const exampleError = new Error('hello world')
    exampleError.code = 'E12345'
    exampleError.status = 404

    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'Error',
        message: 'hello world',
        stack: exampleError.stack,
        code: 'E12345',
        statusCode: 404,
      },
      'should serialize error with code / statusCode'
    )
  })

  await t.test('attached error', async () => {
    const exampleError = new Error('hello world')
    exampleError.code = 'E12345'
    exampleError.statusCode = 404

    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'Error',
        message: 'hello world',
        stack: exampleError.stack,
        code: 'E12345',
        statusCode: 404,
      },
      'should serialize error with code / statusCode'
    )
  })

  await t.test('assigned error', async () => {
    const exampleError = new Error('hello world')
    Object.assign(exampleError, {
      code: 'E12345',
      statusCode: 404,
    })

    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'Error',
        message: 'hello world',
        stack: exampleError.stack,
        code: 'E12345',
        statusCode: 404,
      },
      'should serialize error with code / statusCode'
    )
  })

  await t.test('custom error', async () => {
    const exampleError = new CustomError('hello world', 'sensitive data')
    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'CustomError',
        message: 'hello world',
        stack: exampleError.stack,
      },
      'should serialize error'
    )
  })

  await t.test('no-message no-stack', async () => {
    const exampleError = new NoMessageNoStackError('hello world')
    assert.deepStrictEqual(
      serializeError(exampleError),
      {
        errorType: 'NoMessageNoStackError',
      },
      'should serialize error'
    )
  })

  await t.test('undefined', async () => {
    const results = serializeError(undefined)
    assert.deepStrictEqual(results.errorType, 'Error', 'should serialize error')
    assert.deepStrictEqual(results.message, 'attempted to serialize a non-error, undefined undefined', 'should serialize message')
  })

  await t.test('date', async () => {
    const results = serializeError(new Date())
    assert.deepStrictEqual(results.errorType, 'Error', 'should serialize error')
    assert.deepStrictEqual(results.message, 'attempted to serialize a non-error, object Date', 'should serialize message')
  })

  await t.test('string', async () => {
    const results = serializeError('hello world')
    assert.deepStrictEqual(results.errorType, 'Error', 'should serialize error')
    assert.deepStrictEqual(results.message, 'attempted to serialize a non-error, string String, "hello world"', 'should serialize message')
  })
})
