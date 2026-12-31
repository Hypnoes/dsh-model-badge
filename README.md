# dsh-model-badge

Configurable badges next to model names in the DeepSeek Harness composer model selector.

Targets DeepSeek Harness `0.4.0-rc.2`.

English | [中文](README.zh.md)

---

## What it does

While it is enabled, this plugin is the only source of badges on model names in the composer. It claims the `conversation.input.model.label` slot and renders the whole label itself: the catalog name followed by every pill from each matching model group, in configuration order, with the same shape and tones as the Harness tag component. The official catalog carries one optional badge per model; several is this plugin's extension. Claiming the slot keeps the selector's own rendering — the catalog name plus its `model.badge` — off the label.

A model is configured once: several pills for the same provider + model live in one model group. The plugin replaces the Harness default badge policy: with no groups, or for a model without a matching group, the label is the bare catalog name. Disabling the plugin restores the official badge.

## Install

```sh
dsh plugin --profile <name> add dsh-model-badge
```

Open the bundle's detail page (Plugins in the sidebar → Installed → dsh-model-badge) to configure it: add a model group, pick a provider and a model from the catalog (or leave the model blank for all models), add several badges to that group with their own text and tone, and watch the whole label preview update. Saving applies live without a restart; the page is its own client artifact, loaded the first time you open it.

Or write the profile's `cordis.patch.yml` directly:

```yaml
- id: model-badge
  config:
    labels:
      - provider: deepseek-official
        model: deepseek-flash
        pills:
          - badge: '1017'
          - badge: beta
            color: warning
      - provider: deepseek-account
        pills:
          - badge: Pro
            color: success
```

Both edit the same `labels` field; a save from the page is written to this file.

## Model groups and pills

`labels` is an array of model groups. Each group picks a provider and a model once and lists every pill that model should carry.

Model group fields:

| Field | Required | Meaning |
|---|---|---|
| `provider` | yes | Provider id, as listed under `providers` in the profile |
| `model` | no | Exact model id; omit to skip the model filter and match every model of that provider |
| `name` | no | Exact catalog display name, to disambiguate same-named models; the page does not edit it separately and clears it when the provider or model changes |
| `pills` | yes | The pills drawn for every matching model, at least one |

Pill fields:

| Field | Required | Meaning |
|---|---|---|
| `badge` | yes | Pill text. Quote `'1017'` — unquoted, YAML parses it as a number |
| `color` | no | Tone, described below; defaults to `info` |

`color` accepts three forms:

| Form | Example | Result |
|---|---|---|
| Tone name | `info` `success` `warning` `danger` `neutral` | The Harness tag tone: coloured text over the same colour at 10–12%, or the platform fill for `neutral` |
| Theme token | `--dsw-alias-state-success-primary` | That token as text colour, `info` tint |
| CSS colour | `#c026d3` | That colour as text colour, `info` tint |

All five tones and the theme tokens follow the light and dark palettes automatically.

Matching is evaluated per model, group by group: every group whose `provider` matches and whose `model` / `name` is either unset or equal contributes all of its pills. Groups render in array order and the pills inside a group render in `pills` order. A `provider`-only group therefore marks every model of that provider; a model matching both an all-models group and its own group receives both. When several groups match one model, their pills follow the order of those groups in `labels`.

### Legacy flat rules

Before 1.3.0, each `labels` item was one rule (`provider` / `model` / `name` / `badge` / `color`), so several pills for one model needed several entries. Old entries still load: the Host folds rules that share a target into one model group when it reads the configuration, and the next save writes the grouped shape. There is no manual migration. After folding, the pills of one target sit together at that target's first position, so a provider-wide rule placed between rules of one model no longer interleaves with them.

## How it works

Badge configuration travels from the profile patch to the browser:

1. `cordis.patch.yml` sets the `labels` field (model groups, or legacy flat rules).
2. The Host `Config` validates it and folds legacy flat rules into model groups with a schema transform; `labels` is marked volatile.
3. `settings.describe` projects only volatile fields.
4. The browser's `configForms` service mirrors that projection.
5. The label and the configuration page read `ctx.configForms.get('model-badge')` and subscribe to its snapshot, so a save re-renders both without a restart.

The configuration page registers through `plugins.bundle.config` under the package name and reads its copy from the plugin's `model-badge` locale namespace through `ctx.locale.bind()`, so switching the Harness UI language switches its labels, placeholders and save status; provider and model names stay as the Host catalog spells them. Its provider and model pickers read the Host model catalog through the `models` Remote namespace (`remote.models.catalog()`); the client plugin declares that namespace as `remote:models`. If that catalog request fails, the pickers fall back to free-text inputs and the page logs a warning; saving still works. A provider or model that is no longer in the catalog stays visible as an option marked `not in current catalog` instead of being blanked.

`index.js` disables the auto-generated form for this entry (`settings.configure({ auto: false }, ctx.fiber)`), so the `labels` field is edited in one place.

Badge geometry and tones are copied from the Harness tag stylesheet (`border-radius:999px`, `padding:1px 8px`, `font-size:11px`, `line-height:17px`, `color-mix(... 10%, transparent)`); built-in tones reference `--dsw-alias-*` theme tokens, and a custom CSS colour is used as configured. A badge therefore looks the same as one the selector draws itself.

The badge and page stylesheets are constants. `apply` installs the badge sheet in a `ctx.effect` and removes it when the plugin unloads; the page installs its own sheet while it is mounted, so merely loading a module, before `apply` or mount, writes nothing to the document.

## Known limitations

- **Slot claim at `priority: -1`.** `conversation.input.model.label` is a `single` slot; the plugin claims it for as long as it is enabled, regardless of configured groups, and the registration at `priority: -1` shadows an occupant at the default priority. If the registration is refused, the failure is logged and the selector keeps its own fallback rendering.
- **Catalog badge fallback.** The catalog's `model.badge` is not used as a fallback even for a model with no matching group; for example, the version tag the DeepSeek listing publishes for a model is not drawn.
- **Text-only pills.** The slot is inline content; clicks, focus and selection stay with the model selector.
- **Locally drawn pills.** A runtime import would tie a cosmetic detail to the Harness module table and version, where a mismatch blanks the label.

## Layout

| File | Role |
|---|---|
| `index.js` | Host half: declares `Config` (including the schema transform that folds legacy flat rules into model groups) and disables the generated generic form |
| `labels.js` | Pure function that folds legacy flat rules and model groups into model groups, shared by the Host schema and tests |
| `client.js` | Browser half: claims the model label slot whenever enabled, reads config, draws each group's pills, registers the configuration page entry and its locale dictionaries |
| `client.settings.js` | Configuration page, a package-local client chunk loaded on demand through `require.async` |
| `test/bundle-shape.test.js` | Checks each bundle's opening registration, its id and factory, and that both bundles deliver their registrations when composed into one batch (`npm test`) |
| `test/client-contract.test.js` | Checks the client's `remote:models` declaration and grouped pills on the label slot, the configuration page's catalog read through `remote.models.catalog()`, adding several pills to one model group and saving the grouped shape, and the warning and free-text fallback when that load fails (`npm test`) |
| `test/labels.test.js` | Checks folding of legacy flat rules into groups, idempotence of grouped input, and normalization of mixed shapes (`npm test`) |
| `cordis.patch.yml` | Bundle patch that mounts the plugin |
| `locale/*.json` | Display name and description |
| `icon.svg` | Plugin icon |

Both browser bundles open with `window.__ModuleLoader__.load({ id, factory })`, the only registration form Harness loads; `npm test` fails if either opening registration changes. `dsh.client.inject` only orders plugin activation; runtime dependencies are the imports a bundle declares itself.

## Releasing

Releases run through `.github/workflows/release.yml`: push a `v*` tag, or manually dispatch the `Release` workflow for an existing tag. The workflow runs the tests on Node 24, checks that the tag matches `package.json` version, and publishes with `npm publish` through npm Trusted Publishing (OIDC, no `NPM_TOKEN`).

An existing tag can be published with `gh workflow run release.yml -f tag=v1.3.0`.

To release, bump `package.json` version and `CHANGELOG.md`, commit, then create and push a `vX.Y.Z` tag. The `CI` workflow runs the tests on pushes to `main` and on pull requests. The package's Trusted Publisher on npm must be configured for this repository's `release.yml`.

## License

MIT.
