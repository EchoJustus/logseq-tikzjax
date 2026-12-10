import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prod = process.argv[2] === "production";

const coreDir = fs.existsSync(path.resolve(__dirname, "core"))
	? path.resolve(__dirname, "core")
	: path.resolve(__dirname, "../core");

const { buildCombinedStylesCss, createVirtualEnginePlugin } = await import(
	pathToFileURL(path.join(coreDir, "build/esbuild-support.mjs")).href
);

const banner = `/*
 * Logseq TikZJax — GPL-3.0-or-later (see LICENSE & NOTICE).
 * Source: https://github.com/EchoJustus/logseq-tikzjax
 */
`;

function emitAssets(outDir) {
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(
		path.join(outDir, "styles.css"),
		buildCombinedStylesCss(coreDir, banner),
		"utf8"
	);

	fs.copyFileSync(path.join(__dirname, "index.html"), path.join(outDir, "index.html"));
	fs.copyFileSync(path.join(__dirname, "icon.svg"), path.join(outDir, "icon.svg"));

	const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "package.json"), "utf8"));
	const distPkg = {
		name: pkg.name,
		version: pkg.version,
		description: pkg.description,
		author: pkg.author,
		license: pkg.license,
		main: "index.html",
		logseq: pkg.logseq,
	};
	fs.writeFileSync(
		path.join(outDir, "package.json"),
		JSON.stringify(distPkg, null, 2) + "\n",
		"utf8"
	);
}

const outDir = path.join(__dirname, "dist");

const buildOptions = {
	banner: { js: banner },
	entryPoints: [path.join(__dirname, "src/main.ts")],
	bundle: true,
	format: "iife",
	platform: "browser",
	target: "es2022",
	minify: prod,
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	legalComments: "none",
	treeShaking: true,
	outfile: path.join(outDir, "main.js"),
	plugins: [createVirtualEnginePlugin(coreDir, { minify: prod })],
};

if (prod) {
	await esbuild.build(buildOptions);
	emitAssets(outDir);
} else {
	emitAssets(outDir);
	const ctx = await esbuild.context(buildOptions);
	await ctx.watch();
	console.log("Watching Logseq TikZJax changes -> dist/");
}
