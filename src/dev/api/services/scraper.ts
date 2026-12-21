import type { AxiosResponse } from "axios";
import * as axios from "axios";
import cacheService from "./cache.js";
import { CARD_SETS, ExtractGoal, getCardSetInfo, WIKI_URL } from "./card-sets.js";
import { extractCardsGallerySection, extractPageBodySection } from "./scraper-extract.js";
import { assertNotChallengePage, resolveWikiClientHeaders } from "./wiki-client.js";

export { CARD_SETS, ExtractGoal, getCardSetInfo, WIKI_URL };
export { extractCardsGallerySection, extractPageBodySection };

/** User agent string sent with HTTP requests */
export const USER_AGENT = "Dominion Wiki Dev Scraper (https://github.com/mplewis/dominion-strategy-wiki)";

/** Request timeout in milliseconds (30 seconds) */
const REQUEST_TIMEOUT = 30000;

/** Represents data for a scraped wiki page containing only the requested section */
export interface WikiPageData {
	/** The extracted HTML content */
	content: string;
	/** ISO timestamp of when the content was cached */
	timestamp: string;
	/** Original wiki page URL */
	url: string;
}

/**
 * Fetches a wiki page and extracts the requested section
 * @param url - Full URL to the wiki page
 * @param extractGoal - Which part of the page to extract
 * @param forceRefresh - If true, bypasses cache and fetches fresh content
 * @param clientHeader - Dominion-Wiki-Client header value to bypass Anubis; falls back to the environment
 * @returns Promise containing the extracted page content
 */
export async function fetchWikiPage(
	url: string,
	extractGoal: ExtractGoal,
	forceRefresh: boolean,
	clientHeader?: string,
): Promise<WikiPageData> {
	if (!forceRefresh) {
		const cached = await cacheService.getPageCache(url);
		if (cached) return cached;
	}

	const response: AxiosResponse<string> = await axios.get(url, {
		headers: { "User-Agent": USER_AGENT, ...resolveWikiClientHeaders(clientHeader) },
		timeout: REQUEST_TIMEOUT,
	});

	assertNotChallengePage(response.data);

	const fullContent = response.data;
	const extractedContent =
		extractGoal === ExtractGoal.cardsGallery
			? await extractCardsGallerySection(fullContent)
			: await extractPageBodySection(fullContent);
	const cacheResult = await cacheService.setPageCache(url, extractedContent);

	return {
		content: extractedContent,
		timestamp: cacheResult.timestamp,
		url,
	};
}

/**
 * Fetches a wiki page by card set display name and extracts the requested section
 * @param displayName - Human-readable card set name (e.g., "Dark Ages")
 * @param extractGoal - Which part of the page to extract
 * @param forceRefresh - If true, bypasses cache and fetches fresh content
 * @param clientHeader - Dominion-Wiki-Client header value to bypass Anubis; falls back to the environment
 * @returns Promise containing the extracted page content
 * @throws Error when the display name is not in CARD_SETS
 */
export async function getWikiPageBySetId(
	displayName: string,
	extractGoal: ExtractGoal,
	forceRefresh: boolean,
	clientHeader?: string,
): Promise<WikiPageData> {
	const cardSet = getCardSetInfo(displayName);
	if (!cardSet) throw new Error(`Unknown card set: ${displayName}`);
	return fetchWikiPage(cardSet.url, extractGoal, forceRefresh, clientHeader);
}
