import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const prod = process.argv[2] === "production";

function resolveCoreDir() {
	const standalone = path.resolve(__dirname, "core");
	if (fs.existsSync(standalone)) return standalone;
	return path.resolve(__dirname, "../core");
}

const inlineTextPlugin = {
	name: "inline-text",
	setup(build) {
		build.onResolve({ filter: /^inline:/ }, (args) => ({
			path: path.resolve(args.resolveDir, args.path.slice("inline:".length)),
			namespace: "inline-text",
		}));
		build.onLoad({ filter: /.*/, namespace: "inline-text" }, async (args) => ({
			contents: await fs.promises.readFile(args.path, "utf8"),
			loader: "text",
		}));
	},
};

function emitAssets(outDir) {
	const coreAssets = path.join(resolveCoreDir(), "assets");
	fs.mkdirSync(outDir, { recursive: true });

	const fontsCss = fs.readFileSync(path.join(coreAssets, "fonts.css"), "utf8");
	const uiCss = fs.readFileSync(path.join(coreAssets, "ui.css"), "utf8");
	fs.writeFileSync(path.join(outDir, "styles.css"), `${fontsCss}\n\n${uiCss}\n`, "utf8");

	fs.copyFileSync(path.join(__dirname, "index.html"), path.join(outDir, "index.html"));
	fs.copyFileSync(path.join(__dirname, "icon.svg"), path.join(outDir, "icon.svg"));

	// Write a standalone package.json inside dist/ so dist/ can also be zipped directly for Logseq Marketplace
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
	entryPoints: [path.join(__dirname, "src/main.ts")],
	bundle: true,
	format: "iife",
	target: "es2020",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: path.join(outDir, "main.js"),
	plugins: [inlineTextPlugin],
};

if (prod) {
	await esbuild.build(buildOptions);
	emitAssets(outDir);
} else {
	emitAssets(outDir);
	const ctx = await esbuild.context(buildOptions);
	await ctx.watch();
	console.log("Watching Logseq plugin changes -> dist/");
}
