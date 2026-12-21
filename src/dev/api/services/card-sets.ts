/** Base URL for the Dominion Strategy Wiki */
export const WIKI_URL = "https://wiki.dominionstrategy.com";

/** Which part of a wiki page to extract during scraping */
export enum ExtractGoal {
	/** Extract the full page body content */
	pageContent = "PAGE_CONTENT",
	/** Extract only the Cards gallery section */
	cardsGallery = "CARDS_GALLERY",
}

/** Describes where one card set lives on the wiki and how to scrape it */
export interface CardSetDefinition {
	/** Wiki page name used in URLs (e.g., "Dark_Ages") */
	page: string;
	/** Which part of the page to extract */
	extract: ExtractGoal;
}

/**
 * Map of display names to wiki page names for Dominion card sets
 * Key: Human-readable display name (e.g., "Dark Ages")
 * Value:
 * 	 - page: Wiki page name used in URLs (e.g., "Dark_Ages")
 *   - extract: Which part of the page to extract
 */
export const CARD_SETS: Record<string, CardSetDefinition> = {
	"Base set": { page: "Dominion_(base_set)", extract: ExtractGoal.cardsGallery },
	Intrigue: { page: "Intrigue", extract: ExtractGoal.cardsGallery },
	Seaside: { page: "Seaside", extract: ExtractGoal.cardsGallery },
	Alchemy: { page: "Alchemy", extract: ExtractGoal.cardsGallery },
	Prosperity: { page: "Prosperity", extract: ExtractGoal.cardsGallery },
	"Cornucopia & Guilds": { page: "Cornucopia_%26_Guilds", extract: ExtractGoal.cardsGallery },
	Hinterlands: { page: "Hinterlands", extract: ExtractGoal.cardsGallery },
	"Dark Ages": { page: "Dark_Ages", extract: ExtractGoal.cardsGallery },
	Adventures: { page: "Adventures", extract: ExtractGoal.cardsGallery },
	Empires: { page: "Empires", extract: ExtractGoal.cardsGallery },
	Nocturne: { page: "Nocturne", extract: ExtractGoal.cardsGallery },
	Renaissance: { page: "Renaissance", extract: ExtractGoal.cardsGallery },
	Menagerie: { page: "Menagerie_(expansion)", extract: ExtractGoal.cardsGallery },
	Allies: { page: "Allies", extract: ExtractGoal.cardsGallery },
	Plunder: { page: "Plunder_(expansion)", extract: ExtractGoal.cardsGallery },
	"Rising Sun": { page: "Rising_Sun", extract: ExtractGoal.cardsGallery },
	Promos: { page: "Promo", extract: ExtractGoal.cardsGallery },
	"All Cards": { page: "Legacy_All_Cards_Navbox", extract: ExtractGoal.pageContent },
};

/**
 * Gets card set information by display name
 * @param displayName - Human-readable name (e.g., "Dark Ages")
 * @returns Object with name and URL, or null if not found
 */
export function getCardSetInfo(displayName: string): { name: string; url: string } | null {
	const cardSet = CARD_SETS[displayName];
	if (!cardSet) {
		return null;
	}
	return {
		name: displayName,
		url: `${WIKI_URL}/index.php/${cardSet.page}`,
	};
}
