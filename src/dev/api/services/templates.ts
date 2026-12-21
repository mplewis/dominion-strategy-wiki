import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import * as path from "node:path";

/**
 * Resolves the templates directory, preferring the copy adjacent to the
 * running file and falling back to the source tree for compiled consumers
 * such as dist/scripts.
 */
function resolveTemplatesDir(): string {
	const localDir = path.join(__dirname, "../templates");
	if (existsSync(localDir)) {
		return localDir;
	}
	return path.join(__dirname, "../../../src/dev/api/templates");
}

/** Directory containing the HTML template files */
const TEMPLATES_DIR = resolveTemplatesDir();

/** Token placeholder pattern used inside template files */
const TOKEN_PATTERN = /\{\{([A-Z_]+)\}\}/g;

/**
 * Renders a template file by replacing each {{TOKEN}} placeholder with its value
 * @param filename - Template file name inside the templates directory
 * @param tokens - Placeholder token names mapped to their replacement values
 * @returns The rendered template text
 */
export async function renderTemplate(filename: string, tokens: Record<string, string>): Promise<string> {
	const template = await readFile(path.join(TEMPLATES_DIR, filename), "utf-8");
	return template.replace(TOKEN_PATTERN, (match, token: string) => tokens[token] ?? match);
}
