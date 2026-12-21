import { execSync } from "node:child_process";
import * as fs from "node:fs";
import { build, type Plugin } from "esbuild";
import { log } from "../logging.js";

/** Path to the tsconfig that compiles the wiki userscript to CommonJS */
const TSCONFIG_PATH = "tsconfig.common.json";
/** Compiled CommonJS entry point that esbuild bundles */
const ENTRY_POINT = "dist/cjs/wiki/common.js";
/** Path of the final bundled userscript */
const OUTPUT_FILE = "dist/common.js";
/** Userscript metadata header prepended to the bundle */
const HEADER_PATH = "src/wiki/header.txt";
/** Source directory of the static template assets referenced by the wiki bundle */
const TEMPLATES_SOURCE = "src/wiki/templates";
/** Destination, next to the compiled CJS, that template imports resolve from at bundle time */
const TEMPLATES_DESTINATION = "dist/cjs/wiki/templates";

/**
 * esbuild plugin exposing static template assets as JavaScript modules with a
 * default export. The built-in text loader sets module.exports to the content
 * itself, which does not match the .default access that TypeScript's CommonJS
 * emit produces for a default import, so the plugin wraps the content instead.
 */
const templateAssetLoader: Plugin = {
	name: "template-asset-loader",
	/**
	 * Loads each .html or .css asset as a module exporting the file contents as its default.
	 * @param {PluginBuild} pluginBuild - The esbuild plugin build context
	 * @returns {void}
	 */
	setup(pluginBuild) {
		pluginBuild.onLoad({ filter: /\.(html|css)$/ }, (args) => {
			const contents = fs.readFileSync(args.path, "utf8");
			return { contents: `export default ${JSON.stringify(contents)}`, loader: "js" };
		});
	},
};

/**
 * Builds the wiki userscript: compiles the wiki TypeScript to CommonJS, copies the
 * template assets next to it, bundles everything with esbuild, and prepends the
 * userscript header.
 * @returns {Promise<void>} Resolves when the bundle has been written
 */
async function buildCommon(): Promise<void> {
	log.info("Building TypeScript to CommonJS");
	execSync(`tsc -p ${TSCONFIG_PATH}`, { stdio: "inherit" });

	log.info({ source: TEMPLATES_SOURCE, destination: TEMPLATES_DESTINATION }, "Copying template assets");
	fs.cpSync(TEMPLATES_SOURCE, TEMPLATES_DESTINATION, { recursive: true });

	log.info("Bundling with esbuild");
	await build({
		entryPoints: [ENTRY_POINT],
		bundle: true,
		outfile: OUTPUT_FILE,
		format: "iife",
		platform: "browser",
		target: "es2017",
		minify: false,
		sourcemap: false,
		plugins: [templateAssetLoader],
	});

	if (fs.existsSync(HEADER_PATH)) {
		log.info({ headerPath: HEADER_PATH }, "Adding header to the bundled file");
		const header = fs.readFileSync(HEADER_PATH, "utf8");
		const bundled = fs.readFileSync(OUTPUT_FILE, "utf8");
		fs.writeFileSync(OUTPUT_FILE, header + bundled);
	}

	log.info({ outputFile: OUTPUT_FILE }, "Build completed successfully");
}

buildCommon();
