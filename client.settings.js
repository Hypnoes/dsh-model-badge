window.__ModuleLoader__.load({
	id: "dsh-model-badge",
	chunk: "client.settings.js",
	/**
	 * Configuration page of dsh-model-badge, registered as this package's
	 * `client.settings.js` chunk and loaded with `require.async` when the
	 * Plugins page asks for the bundle's view, so the composer label never pays
	 * for its catalog fetch, form state, or styles. A package-local chunk must
	 * be named `client.<name>.js`. The factory is documented here rather than
	 * above the registration call, which must stay the file's first statement.
	 */
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const { jsx, jsxs } = require("react/jsx-runtime");
		const React = require("react");

		/**
		 * The editor's stylesheet. Every class is prefixed with this plugin's
		 * classes so nothing can collide with the host's own rules.
		 */
		const pageCss = [
			".dsh-mb-page{display:flex;flex-direction:column;gap:18px;padding:4px 0}",
			".dsh-mb-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}",
			".dsh-mb-groups{display:flex;flex-direction:column;gap:12px}",
			".dsh-mb-group{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:8px;background:var(--dsw-alias-bg-layer-1)}",
			".dsh-mb-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) auto;gap:10px;align-items:end}",
			".dsh-mb-field{display:flex;flex-direction:column;gap:5px;min-width:0}",
			".dsh-mb-label{font-size:12px;color:var(--dsw-alias-label-secondary)}",
			".dsh-mb-input,.dsh-mb-select{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:13px;font-family:inherit;outline:none}",
			".dsh-mb-input:focus,.dsh-mb-select:focus{border-color:var(--dsw-alias-state-business-primary)}",
			".dsh-mb-select{appearance:none;cursor:pointer}",
			".dsh-mb-invalid{border-color:var(--dsw-alias-state-error-primary)}",
			".dsh-mb-pill-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,0.6fr) 86px;gap:10px;padding-top:2px}",
			".dsh-mb-pills{display:flex;flex-direction:column;gap:8px}",
			".dsh-mb-pill-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,0.6fr) 86px;gap:10px;align-items:start}",
			".dsh-mb-pill-tone{display:flex;flex-direction:column;gap:5px;min-width:0}",
			".dsh-mb-pill-problem{font-size:12px;color:var(--dsw-alias-state-error-primary)}",
			".dsh-mb-foot{display:flex;align-items:center;gap:10px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2)}",
			".dsh-mb-preview{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;font-size:13px;color:var(--dsw-alias-label-secondary);min-height:20px;min-width:0}",
			".dsh-mb-remove{height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary);font-size:12px;font-family:inherit;cursor:pointer;white-space:nowrap}",
			".dsh-mb-remove:hover{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}",
			".dsh-mb-add{height:30px;padding:0 12px;border:1px dashed var(--dsw-alias-border-l3);border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;font-family:inherit;cursor:pointer;align-self:flex-start}",
			".dsh-mb-add:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l4)}",
			".dsh-mb-actions{display:flex;align-items:center;gap:8px;justify-content:flex-end}",
			".dsh-mb-status{flex:1;font-size:12px;color:var(--dsw-alias-label-tertiary)}",
			".dsh-mb-status[data-tone=error]{color:var(--dsw-alias-state-error-primary)}",
			".dsh-mb-btn{height:30px;padding:0 14px;border-radius:6px;border:1px solid transparent;font-size:13px;font-family:inherit;cursor:pointer}",
			".dsh-mb-btn[data-kind=primary]{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}",
			".dsh-mb-btn[data-kind=ghost]{background:transparent;border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}",
			".dsh-mb-btn:disabled{opacity:.5;cursor:default}",
			".dsh-mb-empty{padding:14px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);font-size:13px;color:var(--dsw-alias-label-tertiary)}"
		].join("");

		/**
		 * Tones the picker offers. The composer's badge and this preview share the
		 * table through the wiring, so a tone retuned here changes both.
		 */
		const DEFAULT_TONES = [
			{ id: "info", label: "Blue" },
			{ id: "success", label: "Green" },
			{ id: "warning", label: "Amber" },
			{ id: "danger", label: "Red" },
			{ id: "neutral", label: "Grey" }
		];

		/** Default tone resolution, for a caller that hands down no tone table. */
		function defaultToneOf(color) {
			const known = typeof color === "string" && DEFAULT_TONES.some((tone) => tone.id === color);
			if (known) return color;
			return typeof color === "string" && color.length > 0 ? "custom" : "info";
		}

		/** Default preview rendering, for a caller that hands down no pill builder. */
		function defaultPreview(item) {
			return jsx("span", { className: "dsh-model-badge-pill", "data-tone": defaultToneOf(item.color), children: item.badge });
		}

		/**
		 * Read the Host-generation model catalog once and keep it: providers with
		 * their models. The catalog comes from the `models` Remote namespace
		 * (`remote.models.catalog()`). A failed load logs a warning and yields an
		 * empty list, which switches the pickers to free text.
		 */
		function useCatalog(remote) {
			const [state, setState] = React.useState({ status: "loading", groups: [] });
			React.useEffect(() => {
				let live = true;
				const load = async () => {
					try {
						const response = await remote.models.catalog();
						if (!live) return;
						if (!response?.ok) {
							console.warn("dsh-model-badge: model catalog request failed", response?.error);
							setState({ status: "failed", groups: [] });
							return;
						}
						const groups = (response.value?.groups ?? [])
							.filter((group) => Array.isArray(group.models) && group.models.length > 0)
							.map((group) => ({
								id: group.id,
								name: group.name ?? group.id,
								models: group.models.map((model) => ({ id: model.id, name: model.name ?? model.id }))
							}));
						setState({ status: "ready", groups });
					} catch (error) {
						if (!live) return;
						console.warn("dsh-model-badge: model catalog load failed", error);
						setState({ status: "failed", groups: [] });
					}
				};
				void load();
				return () => { live = false; };
			}, [remote]);
			return state;
		}

		/** A fresh empty pill. */
		function blankPill() {
			return { badge: "", color: undefined };
		}

		/** A blank model group the editor starts a new card from. */
		function blankGroup(provider) {
			return { provider: provider ?? "", model: undefined, pills: [blankPill()] };
		}

		/**
		 * Model groups as the editor holds them, with unset optional fields
		 * dropped. Legacy flat rules are folded into groups here, at read time: a
		 * schema transform cannot be used because its callback is lost when the
		 * Host serializes the settings schema to the browser. Malformed entries
		 * are dropped so the page can still open.
		 *
		 * A group's optional `name` is passed through untouched: it is normally
		 * derived from `model` by the Host schema, and overwriting it with
		 * `undefined` here would turn a redundant field into a write.
		 */
		function toGroups(value) {
			const raw = value !== null && typeof value === "object" && Array.isArray(value.labels) ? value.labels : [];
			const groups = [];
			const byKey = new Map();
			for (const entry of raw) {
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
					group = { provider, model, name, pills: [] };
					byKey.set(key, group);
					groups.push(group);
				}
				for (const item of rawPills) {
					if (item === null || typeof item !== "object" || typeof item.badge !== "string" || item.badge.length === 0) continue;
					const color = typeof item.color === "string" && item.color.length > 0 ? item.color : undefined;
					group.pills.push({ badge: item.badge, color });
				}
			}
			return groups.filter((group) => group.pills.length > 0);
		}

		/** Compare groups ignoring key order, to decide whether Save is enabled. */
		function sameGroups(a, b) {
			return JSON.stringify(a.map(stableGroup)) === JSON.stringify(b.map(stableGroup));
		}
		function stableGroup(group) {
			return [
				group.provider ?? "",
				group.model ?? "",
				group.name ?? "",
				group.pills.map((item) => [item.badge ?? "", item.color ?? ""])
			];
		}

		/**
		 * Whether this deployment's settings accept writes. The form status alone
		 * is not enough: it stays "loading" until the settings mirror answers, which
		 * an unopened Plugins page never causes, so a missing status would block a
		 * page that is perfectly writable.
		 */
		function editable(snapshot) {
			return snapshot.status !== "unavailable" && snapshot.writable !== false;
		}

		/**
		 * Field-level problems that block a save, keyed by group index. `t` is the
		 * page's locale reader, so validation copy follows the active language.
		 */
		function validate(groups, t) {
			const problems = {};
			groups.forEach((group, index) => {
				const row = {};
				if (group.provider.trim().length === 0) row.provider = t("required");
				if (group.pills.length === 0) row.pills = t("pillsRequired");
				const pills = {};
				group.pills.forEach((item, pillIndex) => {
					if (item.badge.trim().length === 0) pills[pillIndex] = t("required");
				});
				if (Object.keys(pills).length > 0) row.pillProblems = pills;
				if (Object.keys(row).length > 0) problems[index] = row;
			});
			return problems;
		}

		function Field({ label, children }) {
			return jsxs("div", {
				className: "dsh-mb-field",
				children: [jsx("label", { className: "dsh-mb-label", children: label }), children]
			});
		}

		/**
		 * One model group card: provider and model picked once, then every pill
		 * that model should carry, then the group's live preview. The preview is
		 * the composer's own pill builder, handed down by the wiring, so the card
		 * shows exactly what the selector will draw.
		 */
		function GroupCard({ group, index, catalogGroups, problems, tones, toneOf, preview, onChange, onRemove, t }) {
			const catalogReady = catalogGroups.length > 0;
			const known = catalogGroups.find((candidate) => candidate.id === group.provider);
			const modelKnown = known !== undefined && group.model !== undefined
				&& known.models.some((model) => model.id === group.model);
			const rowProblems = problems[index] ?? {};
			const pillProblems = rowProblems.pillProblems ?? {};

			const updateGroup = (patch) => onChange(index, { ...group, ...patch });
			const updatePill = (pillIndex, next) => onChange(index, {
				...group,
				pills: group.pills.map((item, at) => (at === pillIndex ? next : item))
			});

			const providerControl = catalogReady
				? jsxs("select", {
					className: "dsh-mb-select" + (rowProblems.provider === undefined ? "" : " dsh-mb-invalid"),
					value: group.provider,
					"aria-label": "provider",
					onChange: (event) => {
						const next = event.target.value;
						// Clear a model that does not belong to the new provider.
						const nextGroup = catalogGroups.find((candidate) => candidate.id === next);
						const keepModel = nextGroup !== undefined && group.model !== undefined
							&& nextGroup.models.some((model) => model.id === group.model);
						// A hidden `name` filter described the old target; a new target drops it.
						updateGroup({ provider: next, model: keepModel ? group.model : undefined, name: undefined });
					},
					children: [
						jsx("option", { value: "", children: t("chooseProvider") }),
						...catalogGroups.map((candidate) => jsx("option", { value: candidate.id, children: candidate.name })),
						...(group.provider.length > 0 && known === undefined
							? [jsx("option", { value: group.provider, children: group.provider + " (" + t("notInCatalog") + ")" })]
							: [])
					]
				})
				: jsx("input", {
					className: "dsh-mb-input" + (rowProblems.provider === undefined ? "" : " dsh-mb-invalid"),
					value: group.provider,
					"aria-label": "provider",
					placeholder: t("providerPlaceholder"),
					onChange: (event) => updateGroup({ provider: event.target.value, name: undefined })
				});

			const modelControl = known !== undefined
				? jsxs("select", {
					className: "dsh-mb-select",
					value: group.model ?? "",
					"aria-label": "model",
					onChange: (event) => {
						const next = event.target.value;
						updateGroup({ model: next.length === 0 ? undefined : next, name: undefined });
					},
					children: [
						jsx("option", { value: "", children: t("allModels") }),
						...known.models.map((model) => jsx("option", { value: model.id, children: model.name })),
						...(group.model !== undefined && !modelKnown
							? [jsx("option", { value: group.model, children: group.model + " (" + t("notInCatalog") + ")" })]
							: [])
					]
				})
				: jsx("input", {
					className: "dsh-mb-input",
					value: group.model ?? "",
					"aria-label": "model",
					placeholder: t("modelPlaceholder"),
					onChange: (event) => {
						const next = event.target.value.trim();
						updateGroup({ model: next.length === 0 ? undefined : next, name: undefined });
					}
				});

			const pillRows = group.pills.map((item, pillIndex) => {
				const tone = toneOf(item.color);
				const setPill = (field, value) => updatePill(pillIndex, { ...item, [field]: value });
				const badgeControl = jsx("input", {
					className: "dsh-mb-input" + (pillProblems[pillIndex] === undefined ? "" : " dsh-mb-invalid"),
					value: item.badge,
					"aria-label": "badge",
					placeholder: t("badgePlaceholder"),
					onChange: (event) => setPill("badge", event.target.value)
				});
				const toneControl = jsxs("select", {
					className: "dsh-mb-select",
					value: tone,
					"aria-label": "color",
					onChange: (event) => {
						const next = event.target.value;
						if (next === "custom") setPill("color", item.color !== undefined && toneOf(item.color) === "custom" ? item.color : undefined);
						else setPill("color", next === "info" ? undefined : next);
					},
					children: [
						...tones.map((option) => jsx("option", { value: option.id, children: option.label })),
						jsx("option", { value: "custom", children: t("customTone") })
					]
				});
				const customControl = tone === "custom"
					? jsx("input", {
						className: "dsh-mb-input",
						value: item.color ?? "",
						"aria-label": "custom color",
						placeholder: t("customColorPlaceholder"),
						onChange: (event) => setPill("color", event.target.value.length === 0 ? undefined : event.target.value)
					})
					: null;

				return jsxs("div", {
					className: "dsh-mb-pill-row",
					children: [
						badgeControl,
						customControl === null
							? toneControl
							: jsxs("div", { className: "dsh-mb-pill-tone", children: [toneControl, customControl] }),
						jsx("button", {
							type: "button",
							className: "dsh-mb-remove",
							onClick: () => onChange(index, { ...group, pills: group.pills.filter((_, at) => at !== pillIndex) }),
							children: t("removePill")
						})
					]
				}, pillIndex);
			});

			const chosenName = modelKnown ? known.models.find((model) => model.id === group.model).name : group.model;
			const previewChildren = group.provider.trim().length === 0
				? [jsx("span", { children: t("previewHint") })]
				: [
					jsx("span", { children: group.model === undefined ? t("allModels") : chosenName }),
					...group.pills
						.filter((item) => item.badge.length > 0)
						.map((item) => preview({
							provider: group.provider,
							model: group.model ?? "",
							name: group.name,
							badge: item.badge,
							color: item.color
						}))
				];

			return jsxs("div", {
				className: "dsh-mb-group",
				children: [
					jsxs("div", {
						className: "dsh-mb-head",
						children: [
							jsx(Field, { label: t("providerLabel"), children: providerControl }),
							jsx(Field, { label: t("modelLabel"), children: modelControl }),
							jsx("button", {
								type: "button",
								className: "dsh-mb-remove",
								onClick: () => onRemove(index),
								children: t("removeModel")
							})
						]
					}),
					jsxs("div", {
						className: "dsh-mb-pill-head",
						children: [
							jsx("span", { className: "dsh-mb-label", children: t("badgeLabel") }),
							jsx("span", { className: "dsh-mb-label", children: t("toneLabel") }),
							jsx("span", {})
						]
					}),
					group.pills.length === 0
						? null
						: jsx("div", { className: "dsh-mb-pills", children: pillRows }),
					rowProblems.pills === undefined
						? null
						: jsx("div", { className: "dsh-mb-pill-problem", children: rowProblems.pills }),
					jsx("button", {
						type: "button",
						className: "dsh-mb-add",
						onClick: () => updateGroup({ pills: [...group.pills, blankPill()] }),
						children: t("addPill")
					}),
					jsx("div", {
						className: "dsh-mb-foot",
						children: jsx("span", { className: "dsh-mb-preview", children: previewChildren })
					})
				]
			});
		}

		/**
		 * The page's form: a staged copy of the entry's model groups with one
		 * atomic save.
		 *
		 * Reads and writes ride the shared settings form (`configForms`), the same
		 * transport the label occupant uses, so a save here is what the badges
		 * show immediately. The write carries the revision read when editing
		 * STARTED, not the one current at save time: that is what makes a
		 * concurrent change a refusal instead of a silent overwrite. Once a write
		 * is refused the fresh revision becomes the next baseline, so a second
		 * press of Save intentionally replaces that change rather than failing
		 * against a revision that can no longer be reached.
		 */
		function ConfigForm({ ctx, catalog }) {
			const { form, t } = ctx;
			const tones = ctx.tones ?? DEFAULT_TONES;
			const toneOf = ctx.toneOf ?? defaultToneOf;
			const preview = ctx.preview ?? defaultPreview;
			const catalogGroups = catalog.groups;
			// `form` is the configForms controller: React wants a subscribe
			// function and a getSnapshot function, not the snapshot itself.
			const snapshot = React.useSyncExternalStore(
				React.useCallback((listener) => form.subscribe(listener), [form]),
				React.useCallback(() => form.getSnapshot(), [form])
			);

			const stored = React.useMemo(() => toGroups(snapshot.value), [snapshot]);
			const [draft, setDraft] = React.useState(stored);
			/** Revision the edit began against; `undefined` while nothing is edited. */
			const [baseline, setBaseline] = React.useState(undefined);
			const [busy, setBusy] = React.useState(false);
			const [error, setError] = React.useState(null);

			// Adopt what the Host holds only while the draft still matches what it
			// held before: a concurrent change must not discard edits in progress,
			// and a save of our own is folded in when it settles.
			const previousStored = React.useRef(stored);
			React.useEffect(() => {
				const before = previousStored.current;
				if (busy) return;
				previousStored.current = stored;
				setDraft((current) => (sameGroups(current, before) ? stored : current));
			}, [stored, busy]);

			const dirty = !sameGroups(draft, stored);
			const problems = validate(draft, t);
			const blocked = Object.keys(problems).length > 0;
			const unwritable = !editable(snapshot);
			const canSave = dirty && !blocked && !busy && !unwritable;

			const changeGroup = React.useCallback((index, next) => {
				setBaseline((current) => current ?? snapshot.revision);
				setDraft((current) => current.map((group, at) => (at === index ? next : group)));
			}, [snapshot.revision]);
			const removeGroup = React.useCallback((index) => {
				setBaseline((current) => current ?? snapshot.revision);
				setDraft((current) => current.filter((_, at) => at !== index));
			}, [snapshot.revision]);
			const addGroup = React.useCallback(() => {
				setBaseline((current) => current ?? snapshot.revision);
				setDraft((current) => [...current, blankGroup(catalogGroups[0]?.id)]);
			}, [catalogGroups, snapshot.revision]);

			const save = async () => {
				if (!canSave) return;
				const sent = baseline ?? snapshot.revision;
				setBusy(true);
				setError(null);
				const labels = draft.map((group) => {
					const entry = { provider: group.provider.trim() };
					if (group.model !== undefined) entry.model = group.model;
					if (group.name !== undefined) entry.name = group.name;
					entry.pills = group.pills.map((item) => {
						const pill = { badge: item.badge.trim() };
						if (item.color !== undefined) pill.color = item.color;
						return pill;
					});
					return entry;
				});
				const accepted = await form.mutate([{ op: "set", path: ["labels"], value: labels }], sent);
				setBusy(false);
				if (accepted) {
					setBaseline(undefined);
					return;
				}
				// A refused write reloads the mirror, so this snapshot is the Host's
				// current state. A moved revision means a genuine conflict; anything
				// else is a rejection to report as such instead of blaming a conflict.
				const latest = form.getSnapshot();
				if (sent !== undefined && latest.revision !== sent) {
					setBaseline(latest.revision);
					setError(t("saveRejected"));
				} else {
					// Nothing about the revision moved, so the refusal came from the
					// deployment itself (validation, overlay, a released controller);
					// the console keeps the fact the page has no room to show.
					console.warn("dsh-model-badge: the Host refused the configuration write", {
						revision: sent,
						writable: latest.writable,
						status: latest.status
					});
					setError(t("saveFailed"));
				}
			};

			if (snapshot.status === "loading" || snapshot.status === "idle") {
				return jsx("div", { className: "dsh-mb-empty", children: t("loading") });
			}
			if (snapshot.status === "unavailable") {
				return jsx("div", { className: "dsh-mb-empty", children: t("unavailable") });
			}

			return jsxs("div", {
				className: "dsh-mb-page",
				children: [
					jsx("div", { className: "dsh-mb-hint", children: t("hint") }),
					draft.length === 0
						? jsx("div", { className: "dsh-mb-empty", children: t("empty") })
						: jsx("div", {
							className: "dsh-mb-groups",
							children: draft.map((group, index) => jsx(GroupCard, {
								group,
								index,
								catalogGroups,
								problems,
								tones,
								toneOf,
								preview,
								onChange: changeGroup,
								onRemove: removeGroup,
								t
							}, index))
						}),
					jsx("button", { type: "button", className: "dsh-mb-add", onClick: addGroup, children: t("addGroup") }),
					jsxs("div", {
						className: "dsh-mb-actions",
						children: [
							jsx("span", {
								className: "dsh-mb-status",
								"data-tone": error === null ? undefined : "error",
								children: error
									?? (unwritable
										? t("readOnly")
										: blocked
											? t("requiredHint")
											: dirty ? t("unsaved") : "")
							}),
							jsx("button", {
								type: "button",
								className: "dsh-mb-btn",
								"data-kind": "ghost",
								disabled: !dirty || busy,
								onClick: () => { setDraft(stored); setBaseline(undefined); setError(null); },
								children: t("cancel")
							}),
							jsx("button", {
								type: "button",
								className: "dsh-mb-btn",
								"data-kind": "primary",
								disabled: !canSave,
								onClick: () => { void save(); },
								children: busy ? t("saving") : t("save")
							})
						]
					})
				]
			});
		}

		/**
		 * The page's view switch. `ctx` is the wiring the caller passes, `props`
		 * is what the Plugins page supplies (`{ view }`): `"summary"` is the text
		 * shown on the bundle card, anything else is the editor.
		 */
		function ConfigPage({ ctx, props }) {
			const read = ctx.t;
			if (props.view === "summary") return read("summary");
			return jsx(ConfigFormBody, { ctx });
		}

		/**
		 * Load the model catalog for the pickers, then mount the form. Kept apart
		 * from `ConfigPage` so the summary view renders without fetching.
		 */
		function ConfigFormBody({ ctx }) {
			const catalog = useCatalog(ctx.remote);
			if (catalog.status === "loading") return jsx("div", { className: "dsh-mb-empty", children: ctx.t("loading") });
			return jsx(ConfigForm, { ctx, catalog });
		}

		/** The editor's stylesheet, installed by the caller through `ctx.effect`. */
		exports.styles = pageCss;
		/** The page component, mounted by the caller inside its context provider. */
		exports.ConfigPage = ConfigPage;
		return module.exports;
	}
});
