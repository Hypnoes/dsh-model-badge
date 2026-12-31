/**
 * Normalize the persisted `labels` field into model groups.
 *
 * Two shapes are accepted:
 *
 *   legacy rule  { provider, model?, name?, badge, color? }
 *   model group  { provider, model?, name?, pills: [{ badge, color? }] }
 *
 * Rules that share a provider, model and name filter become one group. The
 * group appears at the first target's position and its pills keep their
 * relative order, so a legacy flat list keeps its rendering order except where
 * a provider-wide rule was interleaved between rules for the same model.
 *
 * This function must stay self-contained: `@deepseek-ai/schemastery`
 * serializes a transform callback with `callback.toString()`, so any helper it
 * referenced from module scope would be missing when the schema is cloned.
 * @param value - raw `labels` value from configuration or a schema union.
 * @returns canonical model groups with non-empty pills and no empty targets.
 */
export function normalizeLabels(value) {
	if (!Array.isArray(value)) return [];
	const groups = [];
	const byKey = new Map();
	for (const entry of value) {
		if (entry === null || typeof entry !== "object") continue;
		const provider = typeof entry.provider === "string" ? entry.provider : "";
		if (provider.length === 0) continue;
		const model = typeof entry.model === "string" && entry.model.length > 0 ? entry.model : undefined;
		const name = typeof entry.name === "string" && entry.name.length > 0 ? entry.name : undefined;
		const rawPills = Array.isArray(entry.pills)
			? entry.pills
			: typeof entry.badge === "string" ? [{ badge: entry.badge, color: entry.color }] : [];
		const key = JSON.stringify([provider, model ?? "", name ?? ""]);
		let group = byKey.get(key);
		if (group === undefined) {
			group = name === undefined
				? { provider, ...(model === undefined ? {} : { model }), pills: [] }
				: { provider, ...(model === undefined ? {} : { model }), name, pills: [] };
			byKey.set(key, group);
			groups.push(group);
		}
		for (const pill of rawPills) {
			if (pill === null || typeof pill !== "object" || typeof pill.badge !== "string" || pill.badge.length === 0) continue;
			const color = typeof pill.color === "string" && pill.color.length > 0 ? pill.color : undefined;
			group.pills.push(color === undefined ? { badge: pill.badge } : { badge: pill.badge, color });
		}
	}
	return groups.filter((group) => group.pills.length > 0);
}
