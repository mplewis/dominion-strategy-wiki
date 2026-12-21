import { describe, expect, it } from "vitest";
import { CARD_SETS, getCardSetInfo, WIKI_URL } from "./card-sets.js";

describe("getCardSetInfo", () => {
	it("returns null for an unknown display name", () => {
		expect(getCardSetInfo("Not A Real Set")).toBeNull();
	});

	it("builds the wiki page URL for a known display name", () => {
		expect(getCardSetInfo("Dark Ages")).toEqual({
			name: "Dark Ages",
			url: `${WIKI_URL}/index.php/Dark_Ages`,
		});
	});

	it("resolves every entry in CARD_SETS", () => {
		for (const displayName of Object.keys(CARD_SETS)) {
			expect(getCardSetInfo(displayName)).not.toBeNull();
		}
	});
});
