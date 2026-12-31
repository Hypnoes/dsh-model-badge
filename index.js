/**
 * Host half of dsh-model-badge.
 *
 * The badge rules live in this plugin's config (`labels`). The Config schema
 * marks them volatile, which is what makes them readable through the Host
 * settings seam: `@deepseek-ai/dsh-settings` projects an entry's volatile fields
 * into `settings.describe`, the Web client's `configForms` service mirrors that
 * document, and the browser half of this plugin reads its own entry from there.
 * A non-volatile field would never reach that projection.
 */
import z from "@deepseek-ai/schemastery";

export const name = "model-badge";

/**
 * One pill inside a model group.
 *
 *   badge  pill text (required)
 *   color  `info` (default), `success`, `warning`, `danger`, `neutral` — or a
 *          `--dsw-*` theme token name, or a CSS color
 */
const Pill = z.object({
	badge: z.string().min(1).required(),
	color: z.string()
});

/**
 * One model group: a provider, an optional model / catalog-name filter, and
 * every pill that model should render, in order.
 *
 *   provider  provider id as shown in the model directory (required)
 *   model     exact model id (optional; omit to match every model)
 *   name      exact catalog display name (optional)
 *   pills     the pills drawn for every matching model (required, at least one)
 */
const ModelGroup = z.object({
	provider: z.string().min(1).required(),
	model: z.string(),
	name: z.string(),
	pills: z.array(Pill).required()
});

/**
 * The flat rule shape used before 1.3.0. It is accepted only so an existing
 * configuration keeps loading without an edit. The browser halves fold these
 * entries into model groups when they read the settings snapshot. A group has
 * no `badge`, a legacy rule has no `pills`, which is what lets the union tell
 * them apart. The normalization cannot live in a schema transform: the Host
 * projects a volatile field by serializing its schema to the browser, and the
 * function callback does not survive that serialization, which leaves the
 * configuration page stuck on its loading state.
 */
const LegacyRule = z.object({
	provider: z.string().min(1).required(),
	model: z.string(),
	name: z.string(),
	badge: z.string().min(1).required(),
	color: z.string()
});

export const Config = z.object({
	/**
	 * Model groups this plugin should mark. Each matching group renders all of
	 * its pills, in order, so one model carries several pills without restating
	 * its provider and model. Volatile so the settings seam serves the groups to
	 * the browser and an edit applies without a restart.
	 *
	 * Both shapes are accepted here; the browser halves normalize legacy flat
	 * rules into groups on read, and the next save writes the grouped shape.
	 * Empty (the default) means "no badges": the browser half still occupies the
	 * label seat — that is what keeps the catalog's own badge off the label —
	 * and draws the bare catalog name for every model. Only groups belong here;
	 * the catalog badge is never restated, because the plugin suppresses it.
	 */
	labels: z.array(z.union([ModelGroup, LegacyRule])).default([]).volatile()
});

/**
 * Mount: claim the entry's settings page policy.
 *
 * `auto: false` stops the Plugins page from generating a schema form beside
 * this entry — the browser half ships its own page through
 * `plugins.bundle.config`, and the generated form would offer a second editor
 * for the same field. Per the settings service, that policy belongs to the
 * `apply` of the plugin whose entry it is: the owner must be THIS entry's
 * fiber, which is `ctx.fiber`. The `settings` child context created by
 * `ctx.inject` is a different fiber, so passing it would register the policy
 * under a fiber the settings service never looks up and the generated form
 * would stay enabled.
 * @param ctx - Host plugin context.
 */
export function apply(ctx) {
	ctx.inject(["settings"], (child) => {
		child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), "model-badge: settings page policy");
	});
}
