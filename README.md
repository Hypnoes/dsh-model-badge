# dsh-model-badge

Configurable version badges next to model names in the DeepSeek Harness composer model
selector.

English | [中文](README.zh.md)

---

## What it does

While it is enabled, this plugin is the only source of badges on model names in the
composer. It claims the model-label seat unconditionally and draws one small pill — the
same shape and tones as the Harness' own tag component — for every rule that matches a
model, and nothing else.

That is a deliberate stance, not an oversight: the plugin does not follow the Harness
default badge policy, it replaces it. A catalog marker and a badge you configured are
different claims, and the composer must never present them as one.

Three behavioural rules:

- **Enabled means the plugin owns the badges.** It occupies the label seat even with no
  rules configured, which is what keeps the selector's own rendering — the catalog name
  plus the badge the model catalog declares — off the label. With no rules, no model shows
  any badge; a model with no matching rule shows its bare catalog name.
- **Only configured badges appear.** The catalog's `model.badge` is suppressed rather than
  mirrored, so a model shows a pill only when a rule asks for one. Disabling the plugin is
  what restores the official badge.
- **A model may carry several badges.** Every matching rule renders one pill, in
  configuration order, after the catalog name. The official catalog carries one optional
  badge per model; several is this plugin's extension.

## Install

```sh
dsh plugin --profile <name> add dsh-model-badge
```

Open the bundle's detail page — the **Plugins** entry in the sidebar → **Installed** →
**dsh-model-badge** — to configure it: add rules, pick a provider and model from the
catalog, type the badge text, choose a tone, and watch the preview update. Saving applies
live — no restart. The page is its own
client artifact, loaded the first time you open it.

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

Both edit the same `labels` field; a save from the page lands in this file.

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

All five tones mirror the Harness tag component's own tones — `neutral` uses the platform
fill instead of a tint, exactly like the product's neutral tag — so a badge drawn here is
indistinguishable from one the selector draws itself. Both tones and tokens follow the
light and dark palettes automatically.

Matching is evaluated per model, not per rule: every rule whose `provider` matches and
whose `model`/`name` are either unset or equal gets a pill. A `provider`-only rule
therefore marks every model of that provider.

## How it works

```
cordis.patch.yml labels
  → Host Config (labels marked .volatile())
    → settings.describe (only volatile fields are projected)
      → browser configForms mirror
        → ctx.configForms.get('model-badge')
          → the badge, and the page's preview, subscribe; edits re-render without a restart
```

Badge geometry and tones are copied from the Harness' own tag stylesheet
(`border-radius:999px`, `padding:1px 8px`, `font-size:11px`, `line-height:17px`,
`color-mix(... 10%, transparent)`), so a badge is visually indistinguishable from a
first-party one. A contribution replaces the selector's own rendering entirely: the label
is the catalog name followed by the configured pills, and the selector's catalog badge is
not drawn at all. No Harness Client package is imported — the plugin draws the pill itself
and styles it only with `--dsw-alias-*` tokens. `dsh.client.inject` only orders plugin
activation; it is not a runtime dependency.

## Known limitations

- **This plugin takes over the model-label seat unconditionally.** `conversation.input.model.label`
  is a `single` slot, and the selector renders its own fallback only while nobody occupies
  it. The plugin claims the seat at `priority: -1` for as long as it is enabled — with or
  without rules — because that occupancy is what suppresses the catalog badge. A
  first-party occupant at the default priority keeps the seat if one returns; a refusal is
  logged and the composer keeps that first-party label instead of losing it.

- **Official badges are hidden while the plugin is enabled.** The catalog's `model.badge`
  (the DeepSeek listing's version tag, for one) is deliberately not drawn, even for models
  with no matching rule: the plugin is the badge authority, and silence must be
  distinguishable from the host's own markers. To see the official badge again, disable the
  plugin; to show an equivalent pill, add a rule for that model.

- **Pills are text, not actions.** The seat is inline content; clicks, focus and
  selection stay with the model selector.

- **Pills are drawn locally, not the host `Tag` component.** Geometry and every tone are
  copied from the Harness tag stylesheet, so a pill is visually identical — but no Harness
  Client package is imported. That is deliberate decoupling: the multi-badge list is
  already an extension of the official one-badge model, and a runtime import would tie a
  cosmetic detail to the Harness module table and version, where a mismatch blanks the
  label instead of merely repainting it.

- **Rules live in configuration, not in a generated settings form.** This package ships
  its own page through `plugins.bundle.config`, shown on the bundle's detail page in the
  sidebar's **Plugins** page. `index.js` turns the auto-generated form off for this entry
  (`settings.configure({ auto: false })`), so the same field is not edited by two
  different UIs.

- **Page copy follows the UI language.** The page reads its copy from the plugin's own
  `model-badge` locale namespace through `ctx.locale.bind()`, so switching the Harness
  language switches its labels, placeholders and save status. Provider and model names
  are not translated: they are spelled as the Host catalog spells them.

- **Styles are owned by `apply`.** The badge sheet and the page sheet are constants;
  `apply` installs the badge sheet in a `ctx.effect` and removes it when the plugin
  unloads, and the page installs its own sheet while it is mounted. Nothing is written to
  the document while a module is merely loaded.

- **Every browser bundle starts with its registration call.** Harness takes client code only as
  `window.__ModuleLoader__.load({ id, factory })` registrations, so both bundles open with that
  call and keep their module docs inside the registration. `npm test` fails if either bundle's
  opening registration changes.

Verified against `@deepseek-ai/dsh-desktop-runtime` **0.2.2-rc.5**.

## Layout

| File | Role |
|---|---|
| `index.js` | Host half: declares `Config`, disables the generated generic form |
| `client.js` | Browser half: claims the seat whenever enabled, reads config, draws the configured pills, registers the configuration page entry and the copy both halves show |
| `client.settings.js` | Configuration page, a package-local client chunk loaded on demand through `require.async` |
| `test/bundle-shape.test.js` | Checks each bundle's opening registration, its id and factory, and that both bundles deliver their registrations when composed into one batch (`npm test`) |
| `cordis.patch.yml` | Bundle patch that mounts the plugin |
| `locale/*.json` | Display name and description |
| `icon.svg` | Plugin icon |

## License

MIT.
