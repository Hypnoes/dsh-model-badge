window.__ModuleLoader__.load({
	id: "dsh-model-badge",
	/**
	 * Browser half of dsh-model-badge.
	 *
	 * Fills the `single` slot
	 * `conversation.input.model.label` owned by
	 * `@deepseek-ai/dsh-client-ui-model-selection`, for the composer trigger, the
	 * current-model menu row, and every model option. A contribution replaces
	 * everything the selector draws itself, so while this plugin is enabled it
	 * is the only source of model badges and disabling it restores the official
	 * catalog badge.
	 *
	 * Model groups come from this plugin's `labels` config through
	 * `configForms.get(entryId)`, so edits apply live. The pill is drawn with
	 * theme tokens and imports no Harness Client package, because a throw in a
	 * required one blanks the slot. The factory is documented here rather than
	 * above the registration call, which must stay the file's first statement.
	 */
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const { jsx, jsxs } = require("react/jsx-runtime");
		const React = require("react");

		/** This plugin's Loader entry id — the settings namespace it reads. */
		const ENTRY_ID = "model-badge";

		/** This package's name — the `plugins.bundle.config` key and the style owner. */
		const PACKAGE_NAME = "dsh-model-badge";

		/** Locale namespace of this plugin's visible copy. */
		const NS = "model-badge";

		//#region styles
		/**
		 * The one badge tone table. Every consumer — the label rendered in the
		 * composer and the preview inside the configuration page — derives from
		 * this list, so a tone added, renamed, or retuned here changes both at
		 * once. `label` is the picker's display name; `token` the theme alias,
		 * `mix` its tint strength, and `fallback` the literal colour used when a
		 * token is renamed upstream. `background` names the fill token of a tone
		 * the Harness paints with a flat surface instead of a tint.
		 *
		 * Every value mirrors the Harness tag stylesheet, so a configured pill in
		 * any of these tones is indistinguishable from a first-party tag.
		 */
		const TONES = [
			{ id: "info", label: "Blue", token: "--dsw-alias-state-business-primary", mix: "10%", fallback: "#7aaaff" },
			{ id: "success", label: "Green", token: "--dsw-alias-state-success-primary", mix: "10%", fallback: "#3ddc97" },
			{ id: "warning", label: "Amber", token: "--dsw-alias-state-warn-primary", mix: "12%", fallback: "#f0b429" },
			{ id: "danger", label: "Red", token: "--dsw-alias-state-error-primary", mix: "10%", fallback: "#ff6b6b" },
			{ id: "neutral", label: "Grey", token: "--dsw-alias-label-secondary", mix: "10%", fallback: "#8b8d93", background: "--dsw-alias-bg-module-platform" }
		];
		const TONE_BY_ID = Object.fromEntries(TONES.map((tone) => [tone.id, tone]));

		//#region locales
		/**
		 * This plugin's visible copy, registered in `apply` through
		 * `ctx.locale.register(NS, { zh, en })` and read with
		 * `ctx.locale.bind(NS)`. Model and provider names never pass through
		 * here: they come from the Host catalog and stay as the catalog spells
		 * them.
		 */
		const zh = {
			summary: "为模型名称添加版本胶囊，显示在输入区的模型选择器中。",
			required: "必填",
			requiredHint: "请填写标红的必填项。",
			chooseProvider: "选择 provider",
			providerPlaceholder: "provider id",
			allModels: "全部模型",
			modelPlaceholder: "model id（留空表示全部）",
			badgePlaceholder: "如 1017、新、beta",
			customTone: "自定义",
			customColorPlaceholder: "#c026d3 或 --dsw-alias-…",
			previewHint: "选择 provider 后预览",
			badgeLabel: "胶囊文字",
			remove: "移除",
			loading: "正在读取配置…",
			unavailable: "Host 未提供该项配置，插件可能未启用。",
			hint: "每个模型组选择一个 provider 和一个模型；留空模型表示该 provider 下的全部模型。组内每个胶囊按顺序渲染。",
			empty: "还没有模型组。没有规则时，所有模型都不显示任何胶囊（包括官方目录角标）—— 插件启用期间由它独占徽标。",
			addGroup: "+ 添加模型组",
			addPill: "+ 添加胶囊",
			removeModel: "移除模型",
			removePill: "移除胶囊",
			notInCatalog: "不在当前目录",
			pillsRequired: "至少需要一个胶囊。",
			readOnly: "本部署的设置为只读。",
			unsaved: "有未保存的修改。",
			cancel: "取消",
			save: "保存",
			saving: "保存中…",
			saveRejected: "保存被拒绝：配置在编辑期间已被修改，草稿已保留。再次保存会覆盖那次修改。",
			saveFailed: "保存失败：部署没有接受这次修改，草稿已保留。",
			notReady: "配置页尚未就绪。",
			providerLabel: "提供方 / Provider",
			modelLabel: "模型 / Model",
			toneLabel: "色调 / Color"
		};

		/** English copy; same keys as `zh`. */
		const en = {
			summary: "Adds version badges to model names in the composer model selector.",
			required: "Required",
			requiredHint: "Fill in the fields marked in red.",
			chooseProvider: "Choose a provider",
			providerPlaceholder: "provider id",
			allModels: "All models",
			modelPlaceholder: "model id (blank for all)",
			badgePlaceholder: "e.g. 1017, new, beta",
			customTone: "Custom",
			customColorPlaceholder: "#c026d3 or --dsw-alias-…",
			previewHint: "Preview appears once a provider is chosen",
			badgeLabel: "Badge",
			remove: "Remove",
			loading: "Reading configuration…",
			unavailable: "The Host does not serve this configuration; the plugin may be disabled.",
			hint: "Each model group picks one provider and one model; a blank model matches every model of that provider. Every badge in a group is drawn in order.",
			empty: "No model groups yet. While the plugin is enabled it owns the badge: with no groups, no model shows any badge, the catalog's own included.",
			addGroup: "+ Add model group",
			addPill: "+ Add badge",
			removeModel: "Remove model",
			removePill: "Remove badge",
			notInCatalog: "not in current catalog",
			pillsRequired: "At least one badge is required.",
			readOnly: "Settings are read-only on this deployment.",
			unsaved: "Unsaved changes.",
			cancel: "Cancel",
			save: "Save",
			saving: "Saving…",
			saveRejected: "Save rejected: the configuration changed while you were editing. Your draft is kept; saving again replaces that change.",
			saveFailed: "Save failed: the deployment did not accept these changes. Your draft is kept.",
			notReady: "The configuration page is not ready yet.",
			providerLabel: "Provider",
			modelLabel: "Model",
			toneLabel: "Color"
		};
		//#endregion

		/**
		 * The shipped tag markup, copied rule for rule: the label wrapper and the
		 * `Tag` primitive's tag rule. The official occupant wraps the name and
		 * places the marker as a `Tag` with `tone="info"`, so the *geometry* here
		 * is enough to render exactly like the shipped `1017`.
		 *
		 *   .label{vertical-align:baseline;white-space:nowrap;align-items:center;
		 *          gap:4px;display:inline-flex}
		 *   .tag{display:inline-flex;align-items:center;border-radius:999px;
		 *        corner-shape:round;padding:1px 8px;font-size:11px;
		 *        line-height:17px;font-weight:500;white-space:nowrap}
		 *
		 * The host paints a tag from `._tag_…[data-tone=…]`, a selector scoped to
		 * its own class. This span carries a different class, so the same tone
		 * colours arrive through the `--dsh-mb-fg` / `--dsh-mb-mix` properties
		 * pillStyle() sets on every pill, custom colours included.
		 *
		 * Two additions to that geometry, both about the seat this label is drawn
		 * in rather than about the shipped look:
		 *
		 * - The name is its own shrinkable box (`min-width:0` + ellipsis). The
		 *   host clamps the trigger with `max-width`, and the label sits inside a
		 *   single-line box the host ellipsizes. An inline-flex label is atomic
		 *   there, so without a shrinkable child the name cannot be shortened:
		 *   the badge is what gets clipped away, and — because `text-overflow`
		 *   only reaches inline content, not into a flex box — the name is cut
		 *   mid-glyph with no ellipsis at all.
		 * - The pill never shrinks (`flex:none`), so a tight trigger shortens the
		 *   name and leaves the badge whole. That is the information the badge
		 *   exists to carry.
		 *
		 * `labelCss` is a constant; nothing is written to the document here.
		 * `apply` installs the sheet inside a `ctx.effect`, which also removes it
		 * on unload. The configuration page ships its own sheet from `client.settings.js`.
		 */
		const labelCss = [
			".dsh-model-badge-label{vertical-align:baseline;white-space:nowrap;align-items:center;gap:4px;display:inline-flex;min-width:0;max-width:100%}",
			".dsh-model-badge-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
			".dsh-model-badge-pill{display:inline-flex;align-items:center;flex:none;border-radius:999px;corner-shape:round;padding:1px 8px;font-size:11px;line-height:17px;font-weight:500;white-space:nowrap;background:var(--dsh-mb-bg,color-mix(in srgb,var(--dsh-mb-fg) var(--dsh-mb-mix),transparent));color:var(--dsh-mb-fg)}"
		].join("");

		/**
		 * Resolve a configured colour into the custom properties the badge
		 * stylesheet reads. The composer label and the configuration page's preview
		 * both call this, so a colour can never render one way in the page and
		 * another in the composer.
		 *
		 *   a known tone name  → its alias token and that tone's mix, plus the flat
		 *                        fill token when the tone has one
		 *   a `--dsw-*` token  → that token at the info mix
		 *   any other string   → a literal CSS colour at the info mix
		 *
		 * Unset falls back to `info`.
		 */
		function pillStyle(color) {
			const info = TONE_BY_ID.info;
			const known = typeof color === "string" && Object.prototype.hasOwnProperty.call(TONE_BY_ID, color);
			if (known) {
				const tone = TONE_BY_ID[color];
				const style = { "--dsh-mb-fg": "var(" + tone.token + ", " + tone.fallback + ")", "--dsh-mb-mix": tone.mix };
				if (tone.background !== undefined) {
					// The flat fill keeps the badge readable when the tint token is
					// renamed: falling back to the tint reproduces the older look.
					style["--dsh-mb-bg"] = "var(" + tone.background
						+ ", color-mix(in srgb, var(" + tone.token + ", " + tone.fallback + ") " + tone.mix + ", transparent))";
				}
				return style;
			}
			if (typeof color === "string" && color.length > 0) {
				const fg = color.startsWith("--dsw-") ? "var(" + color + ", " + info.fallback + ")" : color;
				return { "--dsh-mb-fg": fg, "--dsh-mb-mix": info.mix };
			}
			return { "--dsh-mb-fg": "var(" + info.token + ", " + info.fallback + ")", "--dsh-mb-mix": info.mix };
		}

		/**
		 * One badge: a tag carrying the text and a tone. The composer label and the
		 * configuration preview both render through it, so a configured pill looks
		 * the same in both places.
		 *
		 * Colour always arrives through the two custom properties `pillStyle`
		 * sets, for every tone and not just a custom one. The host's `data-tone`
		 * table is scoped to its own `Tag` class (`._tag_…[data-tone=info]`), so
		 * a `data-tone` on this span would never paint anything; the attribute
		 * stays as the semantic record of the tone.
		 * @param item - one matched configured badge.
		 */
		function pill(item) {
			return jsx("span", {
				className: "dsh-model-badge-pill",
				"data-tone": toneOf(item.color),
				style: pillStyle(item.color),
				children: item.badge
			});
		}
		//#endregion

		//#region rules
		/**
		 * Keep the usable model groups of one settings section. An unset or empty
		 * `labels` yields no groups, so the occupying label draws no pill at all.
		 * Legacy flat rules are folded into groups here, at read time: a schema
		 * transform cannot be used because its callback is lost when the Host
		 * serializes the settings schema to the browser. Malformed entries are
		 * dropped so a bad value cannot blank the selector.
		 * @param {unknown} value - one settings section value.
		 */
		function readGroups(value) {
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

		/**
		 * Collect the badges for one provider/model pair: matching groups in
		 * configured order, and within each group its pills in list order.
		 * @returns the matched pills, in render order.
		 */
		function matching(groups, provider, model) {
			const pills = [];
			for (const group of groups) {
				if (group.provider !== provider.id) continue;
				if (group.model !== undefined && group.model !== model.id) continue;
				if (group.name !== undefined && group.name !== model.name) continue;
				for (const item of group.pills) pills.push(item);
			}
			return pills;
		}
		//#endregion

		//#region component
		/**
		 * Render the catalog name followed by every matching configured pill.
		 *
		 * This plugin is the sole badge authority while it is enabled: the seat it
		 * occupies carries the whole label, and the selector's own badge — the
		 * `model.badge` its catalog declares — is deliberately not drawn. Without a
		 * matching rule a model shows its bare catalog name, whatever the catalog
		 * says; disabling the plugin is what restores the official badge.
		 *
		 * Non-interactive: the model selector owns clicks, focus and selection.
		 *
		 * The owner props carry `provider`, `model`, `placement` and `selected`.
		 * A bare `undefined` is still possible right after a declaration change,
		 * and a throw here blanks the model selector itself: fall back to the
		 * catalog name rather than to an error.
		 */
		function LocalModelLabel({ provider, model }) {
			const snapshot = React.useSyncExternalStore(subscribeRules, readSnapshot, readSnapshot);
			const name = model !== null && typeof model === "object" ? model.name : undefined;
			if (provider === undefined || model === undefined) return name;
			const badges = matching(readGroups(snapshot.value), provider, model);
			if (badges.length === 0) return name;
			return jsxs("span", {
				className: "dsh-model-badge-label",
				children: [
					jsx("span", { className: "dsh-model-badge-name", children: name }),
					...badges.map((item) => pill(item))
				]
			});
		}
		//#endregion

		//#region tones
		/** Map a configured `color` value onto the picker's vocabulary. */
		function toneOf(color) {
			if (typeof color === "string" && Object.prototype.hasOwnProperty.call(TONE_BY_ID, color)) return color;
			return typeof color === "string" && color.length > 0 ? "custom" : "info";
		}
		//#endregion

		//#region styles
		/** Identifier of the label sheet: its own `data-plugin-css` and lookup key. */
		const STYLE_ID = PACKAGE_NAME + "/model-badge.css";

		/** Identifier of the configuration page's sheet, installed by its entry. */
		const PAGE_CSS_ID = PACKAGE_NAME + "/settings.css";

		/** Install one stylesheet node unless this plugin already added it. */
		function installSheet(id, css) {
			if (typeof document === "undefined") return;
			if (document.querySelector("style[data-plugin-css=" + JSON.stringify(id) + "]") !== null) return;
			const tag = document.createElement("style");
			tag.dataset.plugin = PACKAGE_NAME;
			tag.dataset.pluginCss = id;
			tag.textContent = css;
			document.head.appendChild(tag);
		}

		/** Remove one stylesheet node this plugin installed, matched by its id. */
		function removeSheet(id) {
			if (typeof document === "undefined") return;
			const selector = "style[data-plugin-css=" + JSON.stringify(id) + "]";
			document.querySelectorAll(selector).forEach((tag) => tag.remove());
		}
		//#endregion

		//#region lazy page
		/** The client plugin context; the page entry is registered from apply(). */
		let pageCtx;

		/**
		 * Load the configuration page's Client artifact once.
		 *
		 * `require.async` resolves a chunk relative to this package, so the editor
		 * parses, links, and fetches its catalog only when the Plugins page asks
		 * for it. A failed load clears the cache, so the next mount retries.
		 *
		 * The chunk name is part of the module-table contract: a relative request
		 * must be `./client.<name>.js`, and that is also the only file name the
		 * Host serves as a chunk. Anything else is rejected before a request is
		 * made.
		 * @returns a promise of the editor's exports.
		 */
		let settingsModule;
		function loadSettings() {
			if (settingsModule === undefined) {
				settingsModule = require.async("./client.settings.js");
				settingsModule.catch(() => {
					settingsModule = undefined;
				});
			}
			return settingsModule;
		}


		/** Shown while `client.settings.js` is on the wire. */
		function PageLoading({ t }) {
			return React.createElement("div", { className: "dsh-mb-empty", children: t("loading") });
		}

		/**
		 * The page's slot entry: paints a loading row, loads `client.settings.js` once,
		 * installs its sheet while mounted, and renders the page it exports with
		 * the wiring that page expects — the shared form, the catalog transport,
		 * and the same tone table and pill builder the label uses, so the preview
		 * cannot drift.
		 *
		 * The page module loads asynchronously, so the mount effect stores the
		 * loaded module and re-renders once rather than suspending the composer
		 * half.
		 * @param props - the entry's own `{ view }` from the Plugins page; `ctx` is
		 * the client plugin context this factory closed over.
		 */
		function PageEntry({ props }) {
			const t = pageCtx.locale.bind(NS);
			const [settings, setSettings] = React.useState(null);
			React.useEffect(() => {
				let live = true;
				loadSettings().then((loaded) => {
					if (live) setSettings(loaded);
				}).catch((error) => {
					if (live) console.error("dsh-model-badge: configuration page failed to load", error);
				});
				return () => {
					live = false;
				};
			}, []);
			React.useEffect(() => {
				if (settings === null) return;
				installSheet(PAGE_CSS_ID, settings.styles);
				return () => removeSheet(PAGE_CSS_ID);
			}, [settings]);
			if (settings === null) return React.createElement(PageLoading, { t });
			// Resolved per render: the provider may have replaced the controller
			// since the page mounted, and only its current one accepts writes.
			const form = pageCtx.configForms.get(ENTRY_ID);
			return React.createElement(settings.ConfigPage, {
				props,
				ctx: { form, remote: pageCtx.remote, t, tones: TONES, toneOf, preview: pill }
			});
		}
		//#endregion

		//#region plugin
		/**
		 * Required services. The associated service keys use Cordis's colon form
		 * (`remote:models`); property access on `ctx.remote` stays dotted. The
		 * picker reads the model catalog through that namespace, and without the
		 * declaration `ctx.remote.models` is absent, which silently degraded the
		 * pickers to free-text inputs. The catalog is fetched once by the editor in
		 * client.settings.js; the label seat reads none of it, because `provider`
		 * and `model` reach it through the selector's props.
		 */
		const inject = ["slots", "configForms", "remote", "remote:models", "locale"];

		/** Returned before the settings service answers, and while it is absent. */
		const LOADING = Object.freeze({ status: "loading", value: undefined });

		/**
		 * The entry's settings controller, resolved through the service on every use.
		 *
		 * `configForms` owns exactly one controller per Host entry and hands the
		 * same instance to every reader — the label, this plugin's page, and the
		 * generated form. The provider releases those controllers when it tears
		 * down; a consumer must not, because the provider keeps the released
		 * instance in its map and every later `get` would hand out a controller
		 * whose writes are refused for good. Resolving through the service (rather
		 * than caching the object) also follows a controller replaced by a
		 * provider remount.
		 */
		function currentForm() {
			return pageCtx === undefined ? undefined : pageCtx.configForms.get(ENTRY_ID);
		}
		const subscribeRules = (listener) => {
			const live = currentForm();
			return live === undefined ? () => {} : live.subscribe(listener);
		};
		const readSnapshot = () => {
			const live = currentForm();
			return live === undefined ? LOADING : live.getSnapshot();
		};

		/**
		 * Mount the label seat and the configuration page.
		 *
		 * The seat is claimed unconditionally, not on demand: enabling the plugin
		 * makes it the sole source of model badges, so with no rules configured it
		 * must still occupy the seat to keep the selector's own catalog badge off
		 * the label. An unusable configuration therefore yields bare catalog names
		 * rather than the official badge.
		 * @param ctx - Client plugin context.
		 */
		function apply(ctx) {
			pageCtx = ctx;
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "model-badge: dictionaries");

			// The stylesheet is a resource like any other: installed while this
			// plugin is mounted, removed with the fiber that added it. Re-checked
			// here rather than at factory time so a reload that leaves the module
			// resident but drops its styles reinstalls them.
			ctx.effect(() => {
				installSheet(STYLE_ID, labelCss);
				return () => removeSheet(STYLE_ID);
			}, "model-badge: styles");

			// Touch the shared controller once so the settings mirror starts
			// reading: the label seat below reads from the first snapshot. Its
			// lifetime belongs to the provider, not to this plugin.
			ctx.configForms.get(ENTRY_ID);

			/**
			 * Claim the label seat. A registration in a `single` slot the selector
			 * declares lazily can be rejected; a rejection must not take the
			 * plugin's other work down, so it is logged and the host's own
			 * rendering stays in place.
			 */
			ctx.effect(() => ctx.slots.inject("conversation.input.model.label", () => {
				try {
					return ctx.slots.register({
						name: "conversation.input.model.label",
						// This slot is `single`: a lower priority number shadows an
						// occupant at the default priority, and -1 also avoids a
						// same-priority collision with such an occupant.
						priority: -1,
						locale: NS
					}, LocalModelLabel);
				} catch (error) {
					console.error("dsh-model-badge: could not claim the model label seat", error);
					return () => {};
				}
			}), "model-badge: label occupant");

			// The bundle's own configuration page, keyed by package name. The editor
			// is a separate Client artifact (client.settings.js) loaded on demand, so the
			// composer label never pays for its catalog fetch, form state, or styles.
			ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: PACKAGE_NAME,
				locale: NS
			}, (props) => React.createElement(PageEntry, { props })));
		}
		//#endregion

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
