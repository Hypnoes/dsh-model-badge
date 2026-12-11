// Checks that every browser bundle opens with one complete registration object. Harness loads client
// code only through `window.__ModuleLoader__.load({ id, factory })` calls and composes bundles by
// concatenating them with `;\n`, so the first statement of a bundle must be that call, and the
// registration must carry the package id and a factory.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

const bundles = [
  ['client.js', 'dsh-model-badge'],
  ['client.settings.js', 'dsh-model-badge'],
]

/** The registration object's source: the opening call through its balanced closing `)`. */
function registrationOf(source) {
  const opening = 'window.__ModuleLoader__.load('
  let depth = 0
  for (let index = opening.length - 1; index < source.length; index += 1) {
    if (source[index] === '(') depth += 1
    if (source[index] === ')' && (depth -= 1) === 0) return source.slice(0, index + 1)
  }
  return undefined
}

/** The registration id a composed batch script delivers for the bundle. */
function deliveredId(script) {
  const ids = []
  const sandbox = { window: { __ModuleLoader__: { load: (registration) => ids.push(registration.id) } } }
  vm.runInNewContext(script, sandbox)
  return ids.at(-1)
}

for (const [file, id] of bundles) {
  test(`${file} opens with a complete registration of "${id}"`, () => {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.ok(source.startsWith('window.__ModuleLoader__.load({'), `${file} must start with the registration call`)
    const registration = registrationOf(source)
    assert.ok(registration !== undefined, `${file} must close its registration call`)
    assert.match(registration, new RegExp(`\\bid\\s*:\\s*["']${id}["']`), `${file} must register the id "${id}"`)
    assert.match(registration, /\bfactory\s*:/, `${file} must register a factory`)
    assert.equal(deliveredId(`${registration};\n`), id, `${file} must deliver its registration`)
  })
}

test('bundles composed into one batch script both deliver', () => {
  const script = bundles
    .map(([file]) => registrationOf(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')))
    .join(';\n')
  const ids = []
  const sandbox = { window: { __ModuleLoader__: { load: (registration) => ids.push(registration.id) } } }
  vm.runInNewContext(`${script};\n`, sandbox)
  assert.equal(ids.length, bundles.length)
  assert.ok(ids.every((id) => id === 'dsh-model-badge'))
})
