# Changelog

## 1.2.2 - 2026-12-27

### Fixed

- The configuration page's provider and model pickers read the model catalog again on
  current Harness releases. The page called `remote.session.modelCatalog()`, which Harness
  removed in `0.2.3-alpha.3` in favour of `remote.models.catalog()`; the failed fetch was
  swallowed and both pickers silently degraded to free-text inputs. The call now logs a
  warning when it fails.
- The client plugin declares `remote:models` instead of the old dotted `remote.session`
  key, as required since Harness `0.4.0-alpha.1`; that release keeps the dotted form only
  as a temporary silent compatibility layer.
- The model label registration no longer supplies a dead `directory` injection that read
  the removed `remote.session.modelDirectoryFor`; it now declares only its `name`,
  `priority`, and `locale` options.

### Changed

- Targets Harness `0.4.0-rc.1`.

## 1.2.1 - 2026-12-11

### Fixed

- Both browser bundles now open with their `window.__ModuleLoader__.load({ id, factory })`
  registration, the only form in which the client loader takes a bundle: `client.js` and the
  `client.settings.js` chunk each put their module docs on the `factory` property so the
  registration call is each bundle's first statement. `npm test` fails if either bundle stops opening with that registration or the
  registration stops carrying the id and factory.

## 1.2.0 - 2026-12-11

### Changed

- The plugin is the only source of model badges while it is enabled. It claims the
  `conversation.input.model.label` slot unconditionally — with or without rules — and
  draws the catalog name followed by the matching configured pills, so the selector's own
  rendering, the badge the model catalog declares, is never drawn. With no rules
  configured, no model shows any badge; a model without a matching rule shows its bare
  catalog name. Disabling the plugin restores the official badge.
- The removed official marker is not restored. Harness `0.2.1-rc.2` deleted
  `@deepseek-ai/dsh-client-ui-deepseek-model-label-1017`, which rendered the fixed `1017`
  pill on `deepseek-flash`; add a rule for that model to restore the pill deliberately.
- Pills stay locally drawn rather than rendering the host `Tag` component. The multi-badge
  list is already a deliberate extension of the official one-badge model, so the plugin
  keeps its cosmetic details decoupled from the Harness module table and version; geometry
  and every tone are copied from the tag stylesheet and verified against it.

### Fixed

- A `neutral` badge paints the Harness tag's own neutral surface
  (`--dsw-alias-bg-module-platform`, with the previous tint as the fallback) instead of a
  10% tint of the secondary label colour.

## 1.1.1 - 2026-11-07

### Fixed

- The configuration page saves again after the plugin is reloaded. The page called
  `dispose()` on the settings controller it borrowed from the shared `configForms`
  service, but that service owns one controller per Host entry and returns the same
  instance: a released one refuses every write, so the page showed values while each
  save was rejected. No consumer disposes a provider-owned controller now, and the
  page and the label resolve it through the service on every use instead of caching it.
- The generated schema form no longer appears beside the custom page. The
  `settings.configure({ auto: false })` policy was registered under the fiber of the
  `settings` child context created by `ctx.inject`, while the service looks the policy up
  by the entry's own fiber, so the policy was never found.
- A refused save reports a real conflict only when the revision moved; a refusal with an
  unchanged revision now says the deployment did not accept the change, and logs the
  facts instead of attributing the failure to a concurrent edit.
- A concurrent change no longer discards the draft being edited, and the write carries
  the revision read when editing began so that a stale revision is refused instead of
  overwritten.
- Saving no longer drops a rule's `name` filter, which the page does not edit but the
  config format supports.
- The configuration page loads again on Harness builds that name every package-local
  client chunk `client.<name>.js`. The page moved from `settings.js` to
  `client.settings.js` and now registers as a chunk of this package
  (`chunk: "client.settings.js"`); `require.async("./settings.js")` is rejected by the
  module table before any request, so the Plugins detail page stayed on its loading row.

## 1.1.0 - 2026-10-31

### Fixed

- A tight composer no longer loses the badge. The name is now the part that shrinks
  (`min-width:0` + ellipsis) while the pill never shrinks (`flex:none`), so a narrow trigger
  shortens the model name and keeps the badge whole; before, the atomic inline-flex label was
  hard-clipped, which dropped the badge entirely and cut the name mid-glyph with no ellipsis.
- Badges carry their configured tone again. The host's `[data-tone=…]` colours are scoped to
  its own `Tag` class, so a `data-tone` on this plugin's span matched nothing; a tone's token
  and mix now reach every pill through `--dsh-mb-fg` / `--dsh-mb-mix`, not only custom colours.

## 1.0.0 - 2026-10-29

Initial release.

- Configuration page on the bundle's own Plugins detail page (`plugins.bundle.config`):
  staged rule rows with add/remove, provider and model pickers read from the model
  catalog, tone picker, live preview, and one revision-checked save.
- The configuration page is a separate client artifact (`settings.js`, loaded with
  `require.async`), so the composer label does not pay for its catalog fetch, form
  state, or styles.
- The configuration page and its summary view read the settings snapshot through the
  controller's `subscribe`/`getSnapshot` pair, so an open form follows live configuration
  changes instead of rendering from a stale object.
- The label slot declared the `inject` and `locale` the model selector relied on, fell
  back to the plain model name when the host passed no `provider`/`model`, and reclaimed
  the slot on the next settings change if the initial registration was refused; release
  1.2.2 removed the `inject` option.
- Style teardown matches this plugin's own `data-plugin-css` id, so unloading never
  removes another sheet that shares the package's `data-plugin`.
- Badge rules match on provider id, optionally narrowed by model id and catalog name.
- Several badges per model; per-rule tone (`info`, `success`, `warning`, `danger`,
  `neutral`), theme token, or CSS colour.
- Zero configuration was inert: with no rules the plugin claimed no slot and the shipped
  `1017` label kept rendering; built-in `1017` rules applied only to models no configured
  rule matches. Release 1.2.0 superseded this: the plugin now claims the label slot
  unconditionally and replaces the catalog badge.
- Live config reload through the Host settings seam (`volatile` + `configForms`).
- Badge geometry, tones, and label markup copied from the Harness tag stylesheet and the
  shipped `1017` occupant; no Harness Client package is imported.
- Configuration page copy is registered in the `model-badge` locale namespace and follows
  the Harness UI language.
- The badge stylesheet is installed by `apply` through `ctx.effect` and removed on unload,
  so loading the module writes nothing to the document.
- `schemastery` is an optional peer, so a profile-installed bundle resolves it from the
  Harness installation.
