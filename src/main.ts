import "@logseq/libs";
import type { SettingSchemaDesc } from "@logseq/libs/dist/LSPlugin.user";
import {
	clearCachedTikzSvgs,
	compileTikzToHtml,
	copyTikzSvgAsPng,
	loadTikzJaxInDocument,
} from "@tikzjax/core";

const COPY_BTN_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21"/><path d="m14 19 3 3v-5.5"/><path d="m17 22 3-3"/><circle cx="9" cy="9" r="2"/></svg>`;

const SETTINGS_SCHEMA: SettingSchemaDesc[] = [
	{
		key: "invertColorsInDarkMode",
		type: "boolean",
		default: true,
		title: "Adapt diagram colors in dark mode",
		description:
			"Automatically adapt default black ink and white fills in TikZ diagrams so axes, arrows, and labels stay legible in dark mode.",
	},
	{
		key: "nonWesternFontPreset",
		type: "enum",
		enumChoices: ["serif", "sans", "kai", "inherit"],
		default: "serif",
		title: "Default non-Western (CJK) font preset",
		description:
			"serif = 宋体·明体 (LaTeX academic default), sans = 黑体·苹方·雅黑, kai = 楷体·霞鹜文楷, inherit = Follow Logseq UI font. Applied uniformly to both SVGs and exported PNGs.",
	},
	{
		key: "nonWesternFontCustom",
		type: "string",
		default: "",
		title: "Custom non-Western CSS font-family (optional)",
		description:
			'When non-empty, overrides the preset above (e.g. "LXGW WenKai", "Source Han Serif SC", serif).',
	},
];

const memoryRenderedCache = new Map<string, string>();
const slotSourceRegistry = new Map<string, string>();
let fencedSeq = 0;

function getHostDocument(): Document | null {
	try {
		if (window.parent && window.parent !== window && window.parent.document) {
			return window.parent.document;
		}
	} catch {
		// Cross-origin restriction
	}
	return null;
}

function injectHostStyles(): void {
	const stylesUrl = new URL("./styles.css", window.location.href).href;
	const hostDoc = getHostDocument();

	if (hostDoc) {
		const existing = hostDoc.getElementById("tikzjax-host-styles");
		if (!existing) {
			const link = hostDoc.createElement("link");
			link.id = "tikzjax-host-styles";
			link.rel = "stylesheet";
			link.href = stylesUrl;
			hostDoc.head.appendChild(link);
		}
		return;
	}

	logseq.provideStyle({
		key: "tikzjax-import",
		style: `@import url("${stylesUrl}");`,
	});
}

function isInvertDarkEnabled(): boolean {
	const raw = logseq.settings?.invertColorsInDarkMode;
	return raw === undefined ? true : Boolean(raw);
}

function getCjkFontSettings(): { preset: string; custom: string } {
	const presetRaw = logseq.settings?.nonWesternFontPreset;
	const customRaw = logseq.settings?.nonWesternFontCustom;
	return {
		preset: typeof presetRaw === "string" && presetRaw.trim() ? presetRaw.trim() : "serif",
		custom: typeof customRaw === "string" ? customRaw.trim() : "",
	};
}

function buildDiagramTemplate(slotId: string, innerSvgHtml: string, invert: boolean): string {
	const extraCls = invert ? "" : " is-preserve";
	return `<div id="tikzjax-wrap-${slotId}" class="tikzjax-container tikzjax-cjk-container${extraCls}" data-tikz-slot="${slotId}">
		${innerSvgHtml}
		<button type="button" class="tikz-copy-button" title="Copy as PNG" aria-label="Copy as PNG" data-tikz-slot="${slotId}" data-on-click="copyTikzPng">${COPY_BTN_ICON}</button>
	</div>`;
}

function extractTikzCodeFromBlockContent(raw: string): string {
	const fencedMatch = raw.match(/```(?:tikz|latex)?\s*([\s\S]*?)```/i);
	if (fencedMatch && fencedMatch[1]) {
		return fencedMatch[1].trim();
	}
	return raw.replace(/\{\{renderer\s+:tikz[^}]*\}\}/gi, "").trim();
}

async function compileWithSettings(source: string): Promise<string> {
	const invert = isInvertDarkEnabled();
	const { preset, custom } = getCjkFontSettings();
	const cacheKey = `${invert ? "1" : "0"}::${preset}::${custom}::${source}`;
	const hit = memoryRenderedCache.get(cacheKey);
	if (hit) return hit;

	const html = await compileTikzToHtml(document, source, {
		invertColorsInDarkMode: invert,
		darkModeBgCss: "var(--ls-primary-background-color)",
		cjkFontFamily: preset,
		cjkFontCustom: custom,
	});

	if (html && html.includes("<svg")) {
		memoryRenderedCache.set(cacheKey, html);
	}
	return html;
}

function main() {
	logseq.useSettingsSchema(SETTINGS_SCHEMA);
	loadTikzJaxInDocument(document);
	injectHostStyles();

	logseq.provideModel({
		async copyTikzPng(e: { dataset?: { tikzSlot?: string } }) {
			const slotId = e?.dataset?.tikzSlot;
			const hostDoc = getHostDocument();
			let svgEl: SVGSVGElement | null = null;

			if (hostDoc && slotId) {
				svgEl = hostDoc.querySelector(
					`[data-tikz-slot="${slotId}"] svg:not(.tikz-copy-button svg)`
				) as SVGSVGElement | null;
			}

			let tempContainer: HTMLDivElement | null = null;
			if (!svgEl && slotId && slotSourceRegistry.has(slotId)) {
				const html = await compileWithSettings(slotSourceRegistry.get(slotId)!);
				tempContainer = document.createElement("div");
				tempContainer.style.cssText = "position:fixed;left:-99999px;top:-99999px;";
				tempContainer.innerHTML = html;
				document.body.appendChild(tempContainer);
				svgEl = tempContainer.querySelector("svg");
			}

			if (!svgEl) {
				await logseq.UI.showMsg("TikZJax: Diagram is not ready yet.", "warning");
				return;
			}

			try {
				const mode = await copyTikzSvgAsPng(svgEl);
				await logseq.UI.showMsg(
					mode === "clipboard"
						? "TikZJax: Copied HD PNG to clipboard"
						: "TikZJax: Downloaded HD PNG",
					"success"
				);
			} catch (err) {
				const msg = err instanceof Error ? err.message : String(err);
				await logseq.UI.showMsg(`TikZJax: Copy PNG failed (${msg})`, "error");
			} finally {
				tempContainer?.remove();
			}
		},
	});

	if (logseq.Experiments?.registerFencedCodeRenderer) {
		logseq.Experiments.registerFencedCodeRenderer("tikz", {
			edit: true,
			render({ content }: { content: string }) {
				const source = (content || "").trim();
				const slotId = `fenced-${++fencedSeq}`;
				slotSourceRegistry.set(slotId, source);

				const invert = isInvertDarkEnabled();
				const { preset, custom } = getCjkFontSettings();
				const cacheKey = `${invert ? "1" : "0"}::${preset}::${custom}::${source}`;
				const cachedSvg = memoryRenderedCache.get(cacheKey);
				if (cachedSvg) {
					const hostDoc = getHostDocument();
					if (hostDoc) {
						setTimeout(() => bindDirectCopyListener(hostDoc, slotId), 0);
					}
					return buildDiagramTemplate(slotId, cachedSvg, invert);
				}

				void compileWithSettings(source).then((svgHtml) => {
					const hostDoc = getHostDocument();
					const mount = hostDoc?.getElementById(`tikzjax-wrap-${slotId}`);
					if (mount && hostDoc) {
						mount.outerHTML = buildDiagramTemplate(slotId, svgHtml, invert);
						bindDirectCopyListener(hostDoc, slotId);
					}
				});

				return `<div id="tikzjax-wrap-${slotId}" class="tikzjax-container tikzjax-cjk-container" data-tikz-slot="${slotId}" style="padding:12px;text-align:center;opacity:0.7;font-size:13px;">Compiling TikZ diagram...</div>`;
			},
		});
	}

	logseq.App.onMacroRendererSlotted(async ({ slot, payload }) => {
		const [type] = payload.arguments;
		if (type !== ":tikz" && type !== "tikz") return;

		const block = await logseq.Editor.getBlock(payload.uuid, {
			includeChildren: true,
		});
		if (!block) return;

		let source = extractTikzCodeFromBlockContent(block.content || "");
		if (!source && Array.isArray(block.children) && block.children.length > 0) {
			const firstChild = block.children[0] as { content?: string };
			source = extractTikzCodeFromBlockContent(firstChild.content || "");
		}

		if (!source) {
			logseq.provideUI({
				key: `tikz-${slot}`,
				slot,
				reset: true,
				template: `<div style="padding:6px 10px;opacity:0.75;font-size:13px;">Add a child <code>\`\`\`tikz</code> block under <code>{{renderer :tikz}}</code>.</div>`,
			});
			return;
		}

		slotSourceRegistry.set(slot, source);
		logseq.provideUI({
			key: `tikz-${slot}`,
			slot,
			reset: true,
			template: `<div style="padding:10px;opacity:0.7;font-size:13px;">Compiling TikZ diagram...</div>`,
		});

		const invert = isInvertDarkEnabled();
		const svgHtml = await compileWithSettings(source);
		logseq.provideUI({
			key: `tikz-${slot}`,
			slot,
			reset: true,
			template: buildDiagramTemplate(slot, svgHtml, invert),
		});
	});

	logseq.Editor.registerSlashCommand("TikZ Diagram", async () => {
		const template = [
			"```tikz",
			"\\begin{tikzpicture}[>=stealth, node distance=3cm]",
			"  \\node[draw, rounded corners] (输入) {输入 $x(t)$};",
			"  \\node[draw, rounded corners, right of=输入] (输出) {输出 $y(t)$};",
			"  \\draw[->] (输入) -- (输出);",
			"\\end{tikzpicture}",
			"```",
		].join("\n");
		await logseq.Editor.insertAtEditingCursor(template);
	});

	logseq.Editor.registerSlashCommand("TikZ: Clear SVG Cache", async () => {
		memoryRenderedCache.clear();
		await clearCachedTikzSvgs();
		await logseq.UI.showMsg("TikZJax: Cleared cached SVGs and preamble snapshots.", "success");
	});
}

function bindDirectCopyListener(hostDoc: Document, slotId: string): void {
	const wrap = hostDoc.getElementById(`tikzjax-wrap-${slotId}`);
	const btn = wrap?.querySelector(".tikz-copy-button") as HTMLButtonElement | null;
	if (!wrap || !btn || btn.dataset.bound === "1") return;
	btn.dataset.bound = "1";
	btn.addEventListener("click", async (evt) => {
		evt.preventDefault();
		evt.stopPropagation();
		const svg = wrap.querySelector("svg:not(.tikz-copy-button svg)") as SVGSVGElement | null;
		if (!svg) return;
		try {
			const mode = await copyTikzSvgAsPng(svg);
			await logseq.UI.showMsg(
				mode === "clipboard"
					? "TikZJax: Copied HD PNG to clipboard"
					: "TikZJax: Downloaded HD PNG",
				"success"
			);
		} catch (err) {
			const msg = err instanceof Error ? err.message : String(err);
			await logseq.UI.showMsg(`TikZJax: Copy PNG failed (${msg})`, "error");
		}
	});
}

logseq.ready(main).catch(console.error);
