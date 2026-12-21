import { afterEach, describe, expect, it } from "vitest";
import { assertNotChallengePage, isChallengePage, WIKI_CLIENT_HEADER_NAME, wikiClientHeaders } from "./wiki-client.js";

afterEach(() => {
	delete process.env.DOMINION_WIKI_CLIENT;
});

describe("isChallengePage", () => {
	it("detects an Anubis interstitial by its markers", () => {
		const challenge = "<!doctype html><html><head><title>Making sure you&#39;re not a bot!</title>";
		expect(isChallengePage(challenge)).toBe(true);
	});

	it("passes raw wikitext and JSON through", () => {
		expect(isChallengePage("MediaWiki:Common.js content")).toBe(false);
		expect(isChallengePage('{"login":{"result":"Success"}}')).toBe(false);
	});
});

describe("assertNotChallengePage", () => {
	it("throws the actionable error for challenge pages", () => {
		expect(() => assertNotChallengePage("anubis challenge page")).toThrow(/DOMINION_WIKI_CLIENT/);
	});

	it("accepts normal content without throwing", () => {
		expect(() => assertNotChallengePage("mw.loader.using();")).not.toThrow();
	});
});

describe("wikiClientHeaders", () => {
	it("builds the header from the environment variable", () => {
		process.env.DOMINION_WIKI_CLIENT = "from-env";
		expect(wikiClientHeaders()[WIKI_CLIENT_HEADER_NAME]).toBe("from-env");
	});

	it("returns no headers when the variable is unset", () => {
		expect(wikiClientHeaders()).toEqual({});
	});

	it("strips an embedded header-name prefix from the 1Password value", () => {
		process.env.DOMINION_WIKI_CLIENT = "Dominion-Wiki-Client: from-1password";
		expect(wikiClientHeaders()[WIKI_CLIENT_HEADER_NAME]).toBe("from-1password");
	});

	it("treats a whitespace-only value as unset", () => {
		process.env.DOMINION_WIKI_CLIENT = "   ";
		expect(wikiClientHeaders()).toEqual({});
	});
});
