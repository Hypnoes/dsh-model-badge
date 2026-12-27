// Pins the client plugin's contract with Harness: the model catalog is read from
// the `models` Remote namespace, the model label slot renders configured pills,
// and the configuration page entry wires the form and the remote into the page.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

/** Copy a value into this realm so deep equality ignores the VM context's prototypes. */
const plain = (value) => JSON.parse(JSON.stringify(value))

/** Run a bundle's registration and return the captured registration object. */
function registrationOf(file, overrides = {}) {
  let registration
  const sandbox = { console, ...overrides, window: { __ModuleLoader__: { load: (value) => { registration = value } } } }
  vm.runInNewContext(read(file), sandbox)
  return registration
}

/** React stubs for one factory: jsx/jsxs build plain trees, hooks are supplied per test. */
function requireFrom(react) {
  const modules = {
    'react/jsx-runtime': {
      jsx: (type, props) => ({ type, props }),
      jsxs: (type, props) => ({ type, props }),
    },
    react,
  }
  return (specifier) => {
    if (!(specifier in modules)) throw new Error(`unexpected module request: ${specifier}`)
    return modules[specifier]
  }
}

/**
 * A minimal React runtime for the plain-JS bundles: each mounted component gets
 * its own hook slots, effects run when the test asks, and a re-render keeps the
 * state those hooks updated. `expand` renders function components down to host
 * elements without relying on their internal names.
 */
function createReactRuntime() {
  const stack = []
  const current = () => stack.at(-1)
  const React = {
    useState: (initial) => {
      const store = current()
      const slot = store.index++
      if (!(slot in store.slots)) store.slots[slot] = typeof initial === 'function' ? initial() : initial
      return [store.slots[slot], (next) => { store.slots[slot] = typeof next === 'function' ? next(store.slots[slot]) : next }]
    },
    useEffect: (fn) => { current().effects.push(fn) },
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    useRef: (initial) => {
      const store = current()
      const slot = store.index++
      if (!(slot in store.slots)) store.slots[slot] = { current: initial }
      return store.slots[slot]
    },
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    createElement: (type, props) => ({ type, props }),
  }
  const renderWith = (store, component, props) => {
    store.index = 0
    store.effects = []
    stack.push(store)
    try {
      return component(props)
    } finally {
      stack.pop()
    }
  }
  const mount = (component, props) => {
    const store = { slots: [], index: 0, effects: [] }
    const mounted = {
      tree: undefined,
      rerender: () => (mounted.tree = renderWith(store, component, props)),
      runEffects: () => store.effects.forEach((fn) => fn()),
    }
    mounted.rerender()
    return mounted
  }
  const expand = (tree) => {
    if (Array.isArray(tree)) return tree.flatMap((node) => expand(node))
    if (tree === null || typeof tree !== 'object' || !('type' in tree && 'props' in tree)) return []
    if (typeof tree.type === 'function') return expand(mount(tree.type, tree.props).tree)
    if (typeof tree.type === 'string') return [tree, ...expand(tree.props?.children)]
    return []
  }
  return { React, mount, expand }
}

test('the client declares the models namespace and renders configured pills on the label slot', () => {
  const registration = registrationOf('client.js')
  assert.equal(registration.id, 'dsh-model-badge')
  const snapshot = {
    status: 'ready',
    value: { labels: [{ provider: 'scnet', model: 'm1', badge: 'Flash', color: 'success' }] },
  }
  const react = {
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    createElement: (type, props) => ({ type, props }),
  }
  const exported = registration.factory(requireFrom(react))
  assert.ok(exported.inject.includes('remote:models'), 'the models Remote namespace must be declared')
  assert.ok(!exported.inject.includes('remote.session'), 'the old dotted service key must be gone')
  assert.ok(!exported.inject.includes('remote.models'), 'the declaration uses the colon form')

  const registrations = []
  const ctx = {
    effect: (fn) => fn(),
    locale: { register: () => () => {} },
    configForms: { get: () => ({ subscribe: () => () => {}, getSnapshot: () => snapshot }) },
    slots: {
      inject: (_name, callback) => callback(),
      register: (options, component) => {
        registrations.push({ options, component })
        return () => {}
      },
    },
    remote: {},
  }
  exported.apply(ctx)

  const label = registrations.find((entry) => entry.options.name === 'conversation.input.model.label')
  assert.ok(label, 'the label slot must be claimed')
  assert.equal(label.options.priority, -1)
  assert.equal(label.options.locale, 'model-badge')
  assert.deepEqual(plain(Object.keys(label.options).sort()), ['locale', 'name', 'priority'])
  assert.equal(registrations.find((entry) => entry.options.name === 'plugins.bundle.config')?.options.key, 'dsh-model-badge')

  const tree = label.component({ provider: { id: 'scnet', name: 'SCNet' }, model: { id: 'm1', name: 'M1' } })
  assert.equal(tree.type, 'span')
  assert.equal(tree.props.className, 'dsh-model-badge-label')
  assert.equal(tree.props.children[0].type, 'span')
  assert.equal(tree.props.children[0].props.className, 'dsh-model-badge-name')
  assert.equal(tree.props.children[0].props.children, 'M1')
  assert.equal(tree.props.children[1].props.children, 'Flash')
})

/** The form snapshot every configuration-page test starts from. */
const formSnapshot = {
  status: 'ready',
  value: { labels: [{ provider: 'scnet', model: 'm1', badge: 'Flash', color: 'success' }] },
  revision: 1,
  writable: true,
}

/** Mount the configuration page, run its effects once, and expose the rendered controls. */
async function pageViewModel(catalog, overrides) {
  const runtime = createReactRuntime()
  const registration = registrationOf('client.settings.js', overrides)
  const exported = registration.factory(requireFrom(runtime.React))
  const ctx = {
    t: (key) => key,
    form: { subscribe: () => () => {}, getSnapshot: () => formSnapshot },
    remote: { models: { catalog } },
  }
  const page = exported.ConfigPage({ ctx, props: { view: 'page' } })
  const body = runtime.mount(page.type, { ctx })
  body.runEffects()
  await new Promise((resolve) => setImmediate(resolve))
  const formElement = body.rerender()
  assert.equal(typeof formElement.type, 'function', 'the page renders the configuration form')
  const form = runtime.mount(formElement.type, formElement.props)
  const controls = () => runtime.expand(form.tree)
    .filter((element) => element.type === 'select' || element.type === 'input')
  const byLabel = (label) => controls().find((element) => element.props['aria-label'] === label)
  const labels = (type) => plain(controls()
    .filter((element) => element.type === type)
    .map((element) => element.props['aria-label'])
    .sort())
  const options = (label) => plain(byLabel(label).props.children
    .map((option) => ({ value: option.props.value, label: option.props.children })))
  return { form, byLabel, labels, options }
}

test('a ready catalog fills the provider and model selectors from the catalog', async () => {
  let calls = 0
  const view = await pageViewModel(async () => {
    calls += 1
    return {
      ok: true,
      value: {
        groups: [
          { id: 'scnet', name: 'SCNet', models: [{ id: 'm1', name: 'M1' }, { id: 'm2' }] },
          { id: 'other', name: 'Other', models: [{ id: 'm9', name: 'M9' }] },
          { id: 'empty', name: 'Empty', models: [] },
        ],
      },
    }
  })
  assert.equal(calls, 1, 'the catalog must be requested from remote.models.catalog()')
  assert.deepEqual(view.labels('select'), ['color', 'model', 'provider'])
  assert.deepEqual(view.labels('input'), ['badge'])
  assert.equal(view.byLabel('provider').props.value, 'scnet')
  assert.deepEqual(view.options('provider'), [
    { value: '', label: 'chooseProvider' },
    { value: 'scnet', label: 'SCNet' },
    { value: 'other', label: 'Other' },
  ])
  assert.equal(view.byLabel('model').props.value, 'm1')
  assert.deepEqual(view.options('model'), [
    { value: '', label: 'allModels' },
    { value: 'm1', label: 'M1' },
    { value: 'm2', label: 'm2' },
  ])

  view.byLabel('model').props.onChange({ target: { value: 'm2' } })
  view.form.rerender()
  assert.equal(view.byLabel('model').props.value, 'm2')

  view.byLabel('provider').props.onChange({ target: { value: 'other' } })
  view.form.rerender()
  assert.equal(view.byLabel('provider').props.value, 'other')
  assert.equal(view.byLabel('model').props.value, '')
  assert.deepEqual(view.options('model'), [
    { value: '', label: 'allModels' },
    { value: 'm9', label: 'M9' },
  ])
})

test('the plugins.bundle.config entry forwards the form and the models remote to the settings page', async () => {
  const runtime = createReactRuntime()
  const settingsExports = registrationOf('client.settings.js').factory(requireFrom(runtime.React))
  const catalog = async () => ({ ok: true, value: { groups: [] } })
  const remote = { models: { catalog } }
  const form = { subscribe: () => () => {}, getSnapshot: () => formSnapshot, mutate: async () => true }
  const formRequests = []
  const baseRequire = requireFrom(runtime.React)
  const clientRequire = (specifier) => baseRequire(specifier)
  clientRequire.async = async (path) => {
    assert.equal(path, './client.settings.js')
    return settingsExports
  }
  const registration = registrationOf('client.js')
  const exported = registration.factory(clientRequire)
  const registrations = []
  const ctx = {
    effect: (fn) => fn(),
    locale: {
      register: () => () => {},
      bind: (ns) => {
        assert.equal(ns, 'model-badge')
        return (key) => `t:${key}`
      },
    },
    configForms: {
      get: (id) => {
        formRequests.push(id)
        return form
      },
    },
    slots: {
      inject: (_name, callback) => callback(),
      register: (options, component) => {
        registrations.push({ options, component })
        return () => {}
      },
    },
    remote,
  }
  exported.apply(ctx)
  const page = registrations.find((entry) => entry.options.name === 'plugins.bundle.config')
  assert.ok(page, 'the configuration page entry must be registered')
  assert.equal(page.options.key, 'dsh-model-badge')
  const slot = runtime.mount(page.component, { view: 'page' })
  assert.equal(typeof slot.tree.type, 'function')
  const entry = runtime.mount(slot.tree.type, slot.tree.props)
  entry.runEffects()
  await new Promise((resolve) => setImmediate(resolve))
  const pageTree = entry.rerender()
  assert.equal(pageTree.type, settingsExports.ConfigPage)
  assert.equal(pageTree.props.props.view, 'page')
  assert.equal(pageTree.props.ctx.remote, remote)
  assert.equal(pageTree.props.ctx.remote.models.catalog, catalog)
  assert.equal(pageTree.props.ctx.form, form)
  assert.equal(pageTree.props.ctx.t('summary'), 't:summary')
  assert.equal(formRequests.at(-1), 'model-badge')
})

for (const [kind, catalog] of [
  ['thrown', async () => { throw new Error('catalog unavailable') }],
  ['refused', async () => ({ ok: false, error: { code: 'models/unavailable', message: 'catalog unavailable' } })],
]) {
  test(`a ${kind} catalog load logs a warning and renders free-text provider and model inputs`, async () => {
    const warnings = []
    const view = await pageViewModel(catalog, {
      console: { warn: (...args) => warnings.push(args) },
    })
    assert.deepEqual(view.labels('select'), ['color'])
    assert.deepEqual(view.labels('input'), ['badge', 'model', 'provider'])
    assert.equal(warnings.length, 1)
    assert.match(warnings[0].map(String).join(' '), /catalog/i)
  })
}
