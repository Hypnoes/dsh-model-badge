// Pins the client plugin's contract with Harness: the model catalog is read from
// the `models` Remote namespace, the model label slot renders configured pills,
// and the configuration page edits one model group with several pills.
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

test('the client declares the models namespace and renders grouped pills on the label slot', () => {
  const registration = registrationOf('client.js')
  assert.equal(registration.id, 'dsh-model-badge')
  const snapshot = {
    status: 'ready',
    value: {
      labels: [
        { provider: 'scnet', pills: [{ badge: 'scnet', color: 'neutral' }] },
        { provider: 'scnet', model: 'm1', pills: [{ badge: 'Flash', color: 'success' }, { badge: '1214' }] },
        { provider: 'scnet', model: 'm2', pills: [{ badge: 'Pro', color: 'warning' }] },
      ],
    },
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

  // Provider-wide group first, then the matching model group; both keep pill order.
  const tree = label.component({ provider: { id: 'scnet', name: 'SCNet' }, model: { id: 'm1', name: 'M1' } })
  assert.equal(tree.type, 'span')
  assert.equal(tree.props.className, 'dsh-model-badge-label')
  assert.deepEqual(plain(tree.props.children.map((child) => child.props.children)), ['M1', 'scnet', 'Flash', '1214'])
  assert.equal(tree.props.children[0].props.className, 'dsh-model-badge-name')

  const second = label.component({ provider: { id: 'scnet', name: 'SCNet' }, model: { id: 'm2', name: 'M2' } })
  assert.deepEqual(plain(second.props.children.map((child) => child.props.children)), ['M2', 'scnet', 'Pro'])

  const bare = label.component({ provider: { id: 'other', name: 'Other' }, model: { id: 'm1', name: 'M1' } })
  assert.equal(bare, 'M1', 'a model with no matching group stays the bare catalog name')
})

test('legacy flat labels are folded into model groups by the label slot', () => {
  const registration = registrationOf('client.js')
  const snapshot = {
    status: 'ready',
    value: {
      labels: [
        { provider: 'scnet', badge: 'scnet', color: 'neutral' },
        { provider: 'scnet', model: 'm1', badge: 'Flash', color: 'success' },
        { provider: 'scnet', badge: 'all', color: 'info' },
        { provider: 'scnet', model: 'm1', badge: '1214' },
      ],
    },
  }
  const react = {
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    createElement: (type, props) => ({ type, props }),
  }
  const exported = registration.factory(requireFrom(react))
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
  const tree = label.component({ provider: { id: 'scnet', name: 'SCNet' }, model: { id: 'm1', name: 'M1' } })
  assert.deepEqual(plain(tree.props.children.map((child) => child.props.children)), ['M1', 'scnet', 'all', 'Flash', '1214'])
})

/** The form snapshot every configuration-page test starts from: one group, two pills. */
const formSnapshot = {
  status: 'ready',
  value: {
    labels: [{
      provider: 'scnet',
      model: 'm1',
      pills: [{ badge: 'Flash', color: 'success' }, { badge: '1214', color: 'warning' }],
    }],
  },
  revision: 1,
  writable: true,
}

/** A ready two-provider catalog shared by the configuration-page tests. */
const readyCatalog = async () => ({
  ok: true,
  value: {
    groups: [
      { id: 'scnet', name: 'SCNet', models: [{ id: 'm1', name: 'M1' }, { id: 'm2' }] },
      { id: 'other', name: 'Other', models: [{ id: 'm9', name: 'M9' }] },
      { id: 'empty', name: 'Empty', models: [] },
    ],
  },
})

/** Mount the configuration page, run its effects once, and expose the rendered controls. */
async function pageViewModel(catalog, overrides = {}, formOptions = {}) {
  const runtime = createReactRuntime()
  const registration = registrationOf('client.settings.js', overrides)
  const exported = registration.factory(requireFrom(runtime.React))
  const state = formOptions.snapshot ?? formSnapshot
  const mutations = []
  const form = {
    subscribe: () => () => {},
    getSnapshot: () => state,
    mutate: async (ops, revision) => {
      mutations.push({ ops: plain(ops), revision })
      return true
    },
    ...formOptions,
  }
  const ctx = {
    t: (key) => key,
    form,
    remote: { models: { catalog } },
  }
  const page = exported.ConfigPage({ ctx, props: { view: 'page' } })
  const body = runtime.mount(page.type, { ctx })
  body.runEffects()
  await new Promise((resolve) => setImmediate(resolve))
  const formElement = body.rerender()
  assert.equal(typeof formElement.type, 'function', 'the page renders the configuration form')
  const mounted = runtime.mount(formElement.type, formElement.props)
  const all = (type) => runtime.expand(mounted.tree).filter((element) => element.type === type)
  const controls = () => runtime.expand(mounted.tree)
    .filter((element) => element.type === 'select' || element.type === 'input')
  const byLabel = (label) => controls().find((element) => element.props['aria-label'] === label)
  const allByLabel = (label) => controls().filter((element) => element.props['aria-label'] === label)
  const labels = (type) => plain(controls()
    .filter((element) => element.type === type)
    .map((element) => element.props['aria-label'])
    .sort())
  const optionsOf = (element) => plain(element.props.children
    .map((option) => ({ value: option.props.value, label: option.props.children })))
  const options = (label) => optionsOf(byLabel(label))
  const buttons = () => all('button').map((button) => ({
    text: button.props.children,
    disabled: button.props.disabled,
    onClick: button.props.onClick,
  }))
  const button = (text) => buttons().find((candidate) => candidate.text === text)
  return { form: mounted, byLabel, allByLabel, labels, options, optionsOf, buttons, button, mutations }
}

test('a ready catalog fills the provider and model selectors from the catalog', async () => {
  let calls = 0
  const view = await pageViewModel(async () => {
    calls += 1
    return readyCatalog()
  })
  assert.equal(calls, 1, 'the catalog must be requested from remote.models.catalog()')
  assert.deepEqual(view.labels('select'), ['color', 'color', 'model', 'provider'])
  assert.deepEqual(view.labels('input'), ['badge', 'badge'])
  assert.deepEqual(view.allByLabel('badge').map((element) => element.props.value), ['Flash', '1214'])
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

test('legacy flat labels open as model group cards in the configuration page', async () => {
  const snapshot = {
    ...formSnapshot,
    value: {
      labels: [
        { provider: 'scnet', badge: 'scnet', color: 'neutral' },
        { provider: 'scnet', model: 'm1', badge: 'Flash', color: 'success' },
        { provider: 'scnet', model: 'm1', badge: '1214' },
        { provider: 'scnet', model: 'm2', badge: 'Pro', color: 'warning' },
      ],
    },
  }
  const view = await pageViewModel(readyCatalog, {}, { snapshot })

  assert.equal(view.allByLabel('provider').length, 3)
  assert.deepEqual(view.allByLabel('model').map((element) => element.props.value), ['', 'm1', 'm2'])
  assert.deepEqual(view.allByLabel('badge').map((element) => element.props.value), ['scnet', 'Flash', '1214', 'Pro'])
})

test('several pills share one model group and saving writes the grouped shape', async () => {
  const view = await pageViewModel(readyCatalog)

  view.allByLabel('badge')[1].props.onChange({ target: { value: 'edited' } })
  view.form.rerender()
  view.button('addPill').onClick()
  view.form.rerender()
  assert.equal(view.allByLabel('badge').length, 3, 'adding a pill keeps it inside the same group')
  assert.equal(view.allByLabel('model').length, 1, 'the model is not selected again')
  assert.equal(view.allByLabel('provider').length, 1)

  view.allByLabel('badge')[2].props.onChange({ target: { value: 'fresh' } })
  view.form.rerender()
  const save = view.button('save')
  assert.equal(save.disabled, false)
  save.onClick()
  await new Promise((resolve) => setImmediate(resolve))

  assert.equal(view.mutations.length, 1)
  assert.deepEqual(view.mutations[0].ops, [{
    op: 'set',
    path: ['labels'],
    value: [{
      provider: 'scnet',
      model: 'm1',
      pills: [
        { badge: 'Flash', color: 'success' },
        { badge: 'edited', color: 'warning' },
        { badge: 'fresh' },
      ],
    }],
  }])
})

test('adding a model group creates a second card and defaults to the first provider', async () => {
  const view = await pageViewModel(readyCatalog)
  view.button('addGroup').onClick()
  view.form.rerender()

  assert.equal(view.allByLabel('provider').length, 2)
  assert.equal(view.allByLabel('model').length, 2)
  assert.equal(view.allByLabel('model')[1].props.value, '')
  assert.equal(view.allByLabel('provider')[1].props.value, 'scnet')
  assert.equal(view.allByLabel('badge').length, 3, 'the new group starts with one empty pill')
  assert.equal(view.button('save').disabled, true, 'an empty pill still blocks saving')
})

test('values missing from the catalog stay visible as options or free text', async () => {
  const snapshot = {
    ...formSnapshot,
    value: {
      labels: [
        { provider: 'gone', model: 'old', pills: [{ badge: 'legacy' }] },
        { provider: 'scnet', model: 'removed', pills: [{ badge: 'removed' }] },
      ],
    },
  }
  const view = await pageViewModel(readyCatalog, {}, { snapshot })

  assert.equal(view.allByLabel('provider')[0].type, 'select')
  assert.equal(view.allByLabel('provider')[0].props.value, 'gone')
  assert.deepEqual(view.optionsOf(view.allByLabel('provider')[0]), [
    { value: '', label: 'chooseProvider' },
    { value: 'scnet', label: 'SCNet' },
    { value: 'other', label: 'Other' },
    { value: 'gone', label: 'gone (notInCatalog)' },
  ])

  const models = view.allByLabel('model')
  assert.equal(models[0].type, 'input', 'a provider outside the catalog falls back to a model text input')
  assert.equal(models[0].props.value, 'old')
  assert.equal(models[1].type, 'select')
  assert.equal(models[1].props.value, 'removed')
  assert.deepEqual(view.optionsOf(models[1]), [
    { value: '', label: 'allModels' },
    { value: 'm1', label: 'M1' },
    { value: 'm2', label: 'm2' },
    { value: 'removed', label: 'removed (notInCatalog)' },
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
    assert.deepEqual(view.labels('select'), ['color', 'color'])
    assert.deepEqual(view.labels('input'), ['badge', 'badge', 'model', 'provider'])
    assert.equal(warnings.length, 1)
    assert.match(warnings[0].map(String).join(' '), /catalog/i)
  })
}
