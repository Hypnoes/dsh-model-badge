# dsh-model-badge

Configurable badges next to model names in the DeepSeek Harness composer model selector.

Targets DeepSeek Harness `0.4.0-rc.1`.

English | [中文](README.zh.md)

---

## What it does

While it is enabled, this plugin is the only source of badges on model names in the composer. It claims the `conversation.input.model.label` slot and renders the whole label itself: the catalog name followed by one small pill, with the same shape and tones as the Harness tag component, for every matching rule in configuration order. The official catalog carries one optional badge per model; several is this plugin's extension. Claiming the slot keeps the selector's own rendering — the catalog name plus its `model.badge` — off the label.

The plugin replaces the Harness default badge policy: with no rules, or for a model without a matching rule, the label is the bare catalog name. Disabling the plugin restores the official badge.

## Install

```sh
dsh plugin --profile <name> add dsh-model-badge
```

Open the bundle's detail page (Plugins in the sidebar → Installed → dsh-model-badge) to configure it: add rules, pick a provider and model from the catalog, type the badge text, choose a tone, and watch the preview update. Saving applies live without a restart; the page is its own client artifact, loaded the first time you open it.

Or write the profile's `cordis.patch.yml` directly:

```yaml
- id: model-badge
  config:
    labels:
      - provider: deepseek-official
        model: deepseek-flash
        badge: '1017'
      - provider: deepseek-account
        model: deepseek-v4-pro
        badge: Pro
        color: success
```

Both edit the same `labels` field; a save from the page is written to this file.

## Rules

| Field | Required | Meaning |
|---|---|---|
| `provider` | yes | Provider id, as listed under `providers` in the profile |
| `model` | no | Exact model id; omit to match every model of that provider |
| `name` | no | Exact catalog display name, to disambiguate same-named models |
| `badge` | yes | Pill text. Quote `'1017'` — unquoted, YAML parses it as a number |
| `color` | no | Tone, described below; defaults to `info` |

`color` accepts three forms:

| Form | Example | Result |
|---|---|---|
| Tone name | `info` `success` `warning` `danger` `neutral` | The Harness tag tone: coloured text over the same colour at 10–12%, or the platform fill for `neutral` |
| Theme token | `--dsw-alias-state-success-primary` | That token as text colour, `info` tint |
| CSS colour | `#c026d3` | That colour as text colour, `info` tint |

All five tones and the theme tokens follow the light and dark palettes automatically.

Matching is evaluated per model: every rule whose `provider` matches and whose `model` / `name` is either unset or equal gets a pill. A `provider`-only rule therefore marks every model of that provider.

## How it works

Badge rules travel from the profile patch to the browser:

1. `cordis.patch.yml` sets the `labels` field.
2. The Host `Config` marks `labels` volatile.
3. `settings.describe` projects only volatile fields.
4. The browser's `configForms` service mirrors that projection.
5. The label and the configuration page read `ctx.configForms.get('model-badge')` and subscribe to its snapshot, so a save re-renders both without a restart.

The configuration page registers through `plugins.bundle.config` under the package name and reads its copy from the plugin's `model-badge` locale namespace through `ctx.locale.bind()`, so switching the Harness UI language switches its labels, placeholders and save status; provider and model names stay as the Host catalog spells them. Its provider and model pickers read the Host model catalog through the `models` Remote namespace (`remote.models.catalog()`); the client plugin declares that namespace as `remote:models`. If that catalog request fails, the pickers fall back to free-text inputs and the page logs a warning; saving still works.

`index.js` disables the auto-generated form for this entry (`settings.configure({ auto: false }, ctx.fiber)`), so the `labels` field is edited in one place.

Badge geometry and tones are copied from the Harness tag stylesheet (`border-radius:999px`, `padding:1px 8px`, `font-size:11px`, `line-height:17px`, `color-mix(... 10%, transparent)`); built-in tones reference `--dsw-alias-*` theme tokens, and a custom CSS colour is used as configured. A badge therefore looks the same as one the selector draws itself.

The badge and page stylesheets are constants. `apply` installs the badge sheet in a `ctx.effect` and removes it when the plugin unloads; the page installs its own sheet while it is mounted, so merely loading a module, before `apply` or mount, writes nothing to the document.

## Known limitations

- **Slot claim at `priority: -1`.** `conversation.input.model.label` is a `single` slot; the plugin claims it for as long as it is enabled, regardless of configured rules, and the registration at `priority: -1` shadows an occupant at the default priority. If the registration is refused, the failure is logged and the selector keeps its own fallback rendering.
- **Catalog badge fallback.** The catalog's `model.badge` is not used as a fallback even for a model with no matching rule; for example, the version tag the DeepSeek listing publishes for a model is not drawn.
- **Text-only pills.** The slot is inline content; clicks, focus and selection stay with the model selector.
- **Locally drawn pills.** A runtime import would tie a cosmetic detail to the Harness module table and version, where a mismatch blanks the label.

## Layout

| File | Role |
|---|---|
| `index.js` | Host half: declares `Config`, disables the generated generic form |
| `client.js` | Browser half: claims the model label slot whenever enabled, reads config, draws the configured pills, registers the configuration page entry and its locale dictionaries |
| `client.settings.js` | Configuration page, a package-local client chunk loaded on demand through `require.async` |
| `test/bundle-shape.test.js` | Checks each bundle's opening registration, its id and factory, and that both bundles deliver their registrations when composed into one batch (`npm test`) |
| `test/client-contract.test.js` | Checks the client's `remote:models` declaration and configured pills on the label slot, the configuration page's catalog read through `remote.models.catalog()`, its provider and model selects, and the warning and free-text fallback when that load fails (`npm test`) |
| `cordis.patch.yml` | Bundle patch that mounts the plugin |
| `locale/*.json` | Display name and description |
| `icon.svg` | Plugin icon |

Both browser bundles open with `window.__ModuleLoader__.load({ id, factory })`, the only registration form Harness loads; `npm test` fails if either opening registration changes. `dsh.client.inject` only orders plugin activation; runtime dependencies are the imports a bundle declares itself.

## License

MIT.
