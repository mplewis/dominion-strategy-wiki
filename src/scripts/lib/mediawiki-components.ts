import * as axios from "axios";
import type { MediaWikiConfig } from "./mediawiki-types.js";
import { assertNotChallengePage, wikiClientHeaders } from "./wiki-client.js";

/** Maps wiki category names to the game component types they identify */
const CATEGORY_TO_TYPE: Record<string, string> = {
	"Event cards": "Event",
	"Project cards": "Project",
	"Landmark cards": "Landmark",
	"Way cards": "Way",
	"Boon cards": "Boon",
	"Hex cards": "Hex",
	"State cards": "State",
	"Artifact cards": "Artifact",
	"Trait cards": "Trait",
};

/** Prioritized wiki templates to return for cards that match more than one */
const WIKI_TEMPLATES = [
	{ type: "Event", template: "Event" },
	{ type: "Project", template: "Project" },
	{ type: "Landmark", template: "Landmark" },
	{ type: "Way", template: "Way" },
	{ type: "Boon", template: "Boon" },
	{ type: "Hex", template: "Hex" },
	{ type: "State", template: "State" },
	{ type: "Artifact", template: "Artifact" },
	{ type: "Trait", template: "Trait" },
];

/** If none match, use Template:Card */
const DEFAULT_WIKI_TEMPLATE = "Card";

/** A single category entry as reported by the MediaWiki categories prop */
interface PageCategory {
	title: string;
}

/** Query the type of a game component using the Categories API */
export async function queryComponentType(config: MediaWikiConfig, name: string): Promise<string[]> {
	const apiUrl = `${config.baseUrl}/api.php`;
	const params = new URLSearchParams({
		action: "query",
		prop: "categories",
		titles: name,
		format: "json",
	});
	const response = await axios.get(apiUrl, { params, headers: wikiClientHeaders() });
	assertNotChallengePage(typeof response.data === "string" ? response.data : JSON.stringify(response.data));
	if (response.data.error) throw new Error(`MediaWiki API error: ${response.data.error.info}`);
	const pages = response.data.query?.pages;
	if (!pages) return [];

	const pageId = Object.keys(pages)[0];
	const page = pages[pageId];
	const categories = (page.categories ?? []) as PageCategory[];

	const types: string[] = [];
	for (const category of categories) {
		const categoryType = CATEGORY_TO_TYPE[category.title.replace("Category:", "")];
		if (categoryType) types.push(categoryType);
	}

	if (types.length === 0 && categories.some((category) => category.title.replace("Category:", "") === "Cards")) {
		types.push("Card");
	}

	return types;
}

/** Determine the appropriate template type for a given component */
export function getTemplateTypeForComponent(types: string[]): string {
	for (const { type, template } of WIKI_TEMPLATES) {
		if (types.includes(type)) return template;
	}
	return DEFAULT_WIKI_TEMPLATE;
}
