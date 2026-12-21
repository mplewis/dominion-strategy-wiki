// Scrape all card classes from the wiki and save to tmp/cost-classes.json.
// Run with `pnpx tsx src/scripts/scrape-all-card-cost-classes.ts`

import "dotenv/config";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as cheerio from "cheerio";
import { CARD_SETS, ExtractGoal, fetchWikiPage, WIKI_URL } from "../dev/api/services/scraper.js";
import { log } from "../logging.js";

/** Matches card cost class names like cost3, cost$4, cost2P, cost3*, and cost4+ */
const COST_CLASS_PATTERN = /^cost(\$)?(\d\d)?([*+])?((\d\d)[Dd])?([Pp])?$/i;

/** Collect the set of card cost class names used across all card set pages */
async function scrapeAllCardCostClasses(): Promise<string[]> {
	const cardSets = Object.keys(CARD_SETS).map((name) => ({
		name,
		url: `${WIKI_URL}/index.php/${CARD_SETS[name].page}`,
	}));
	log.info({ count: cardSets.length }, "Scraping card sets");

	const allCostClasses = new Set<string>();
	for (const cardSet of cardSets) {
		log.info({ cardSet: cardSet.name }, "Processing card set");
		const pageData = await fetchWikiPage(cardSet.url, ExtractGoal.cardsGallery, true);
		const $ = cheerio.load(pageData.content);
		$(".cardcost").each((_i, element) => {
			const classList = $(element).attr("class")?.split(/\s+/) || [];
			for (const className of classList) {
				if (COST_CLASS_PATTERN.test(className)) allCostClasses.add(className);
			}
		});
	}
	return Array.from(allCostClasses).sort();
}

/** Scrape every card set page and write the sorted cost class list to disk */
async function main(): Promise<void> {
	log.info("Starting card cost class scraping");
	const costClasses = await scrapeAllCardCostClasses();
	log.info({ count: costClasses.length, classes: costClasses }, "Found unique cost classes");

	const outputPath = path.join(process.cwd(), "tmp", "cost-classes.json");
	await fs.writeFile(outputPath, JSON.stringify(costClasses, null, 2));
	log.info({ outputPath }, "Results written");
}

main();
