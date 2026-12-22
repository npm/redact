const { redactLog } = require('..')
const { test } = require('node:test')
const assert = require('node:assert/strict')

test('redactLog', () => {
  assert.strictEqual(
    redactLog(),
    undefined,
    'should return undefined item'
  )

  assert.strictEqual(
    redactLog(null),
    null,
    'should return null'
  )

  assert.strictEqual(
    redactLog(1234),
    1234,
    'should return numbers'
  )

  assert.strictEqual(
    redactLog('  ==  = = '),
    '  ==  = = ',
    'should return same string with only separators'
  )

  assert.strictEqual(
    redactLog(''),
    '',
    'should return empty string'
  )

  assert.strictEqual(
    redactLog('https://user:pass@registry.npmjs.org/'),
    'https://user:***@registry.npmjs.org/',
    'should replace single item'
  )

  assert.strictEqual(
    redactLog(`https://registry.npmjs.org/path/npm_${'a'.repeat('36')}`),
    'https://registry.npmjs.org/path/npm_***',
    'should replace single item token'
  )

  assert.strictEqual(
    redactLog(`https://registry.npmjs.org/path/ac21ea09-80e1-4f87-a48f-c683c561b287/more/paths`),
    'https://registry.npmjs.org/path/***/more/paths',
    'should redact guid'
  )

  assert.strictEqual(
    redactLog('https://example.npmjs.org'),
    'https://example.npmjs.org',
    'should not replace single item with no password'
  )

  assert.strictEqual(
    redactLog('foo bar https://example.npmjs.org lorem ipsum'),
    'foo bar https://example.npmjs.org lorem ipsum',
    'should not replace single item with no password with multiple items'
  )

  assert.strictEqual(
    redactLog('https://user:pass@registry.npmjs.org/ http://a:b@reg.github.com'),
    'https://user:***@registry.npmjs.org/ http://a:***@reg.github.com',
    'should replace multiple items on a string'
  )

  assert.strictEqual(
    redactLog('Something https://user:pass@registry.npmjs.org/ foo bar'),
    'Something https://user:***@registry.npmjs.org/ foo bar',
    'should replace single item within a phrase'
  )

  assert.strictEqual(
    redactLog('Something --x=https://user:pass@registry.npmjs.org/ foo bar'),
    'Something --x=https://user:***@registry.npmjs.org/ foo bar',
    'should replace single item within a phrase separated by ='
  )

  assert.deepStrictEqual(
    redactLog([
      'Something https://user:pass@registry.npmjs.org/ foo bar',
      'http://foo:bar@registry.npmjs.org',
      'http://example.npmjs.org',
    ]),
    [
      'Something https://user:***@registry.npmjs.org/ foo bar',
      'http://foo:***@registry.npmjs.org',
      'http://example.npmjs.org',
    ],
    'should replace items in an array'
  )

  assert.deepStrictEqual(
    redactLog([
      'Something --x=https://user:pass@registry.npmjs.org/ foo bar',
      '--url=http://foo:bar@registry.npmjs.org',
      '--url=http://example.npmjs.org',
    ]),
    [
      'Something --x=https://user:***@registry.npmjs.org/ foo bar',
      '--url=http://foo:***@registry.npmjs.org',
      '--url=http://example.npmjs.org',
    ],
    'should replace items in an array with equals'
  )

  assert.deepStrictEqual(
    redactLog([
      'Something https://user:pass@registry.npmjs.org/ foo bar',
      null,
      [],
    ]),
    [
      'Something https://user:***@registry.npmjs.org/ foo bar',
      null,
      [],
    ],
    'should ignore invalid items of array'
  )
})
