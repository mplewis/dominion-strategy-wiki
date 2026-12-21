import { afterEach, describe, expect, it } from "vitest";
import {
	assertNotChallengePage,
	isChallengePage,
	resolveWikiClientHeaders,
	WIKI_CLIENT_HEADER_NAME,
} from "./wiki-client.js";

afterEach(() => {
	delete process.env.DOMINION_WIKI_CLIENT;
});

describe("isChallengePage", () => {
	it("detects an Anubis interstitial by its markers", () => {
		const challenge = "<!doctype html><html><head><title>Making sure you&#39;re not a bot!</title>";
		expect(isChallengePage(challenge)).toBe(true);
	});

	it("passes normal wikitext and JSON through", () => {
		expect(isChallengePage("{{Card|Silver}} costs 3.")).toBe(false);
		expect(isChallengePage('{"query":{"tokens":{}}}')).toBe(false);
	});
});

describe("assertNotChallengePage", () => {
	it("throws the actionable error for challenge pages", () => {
		expect(() => assertNotChallengePage("anubis challenge page")).toThrow(/Dominion-Wiki-Client/);
	});

	it("accepts normal content without throwing", () => {
		expect(() => assertNotChallengePage("|{{Card|Pillage}} || 2024-11-26")).not.toThrow();
	});
});

describe("resolveWikiClientHeaders", () => {
	it("prefers the explicit value over the environment", () => {
		process.env.DOMINION_WIKI_CLIENT = "from-env";
		const headers = resolveWikiClientHeaders("from-request");
		expect(headers[WIKI_CLIENT_HEADER_NAME]).toBe("from-request");
	});

	it("falls back to the environment variable", () => {
		process.env.DOMINION_WIKI_CLIENT = "from-env";
		const headers = resolveWikiClientHeaders();
		expect(headers[WIKI_CLIENT_HEADER_NAME]).toBe("from-env");
	});

	it("returns no headers when neither source is set", () => {
		expect(resolveWikiClientHeaders()).toEqual({});
	});

	it("trims surrounding whitespace from the value", () => {
		const headers = resolveWikiClientHeaders("  padded  ");
		expect(headers[WIKI_CLIENT_HEADER_NAME]).toBe("padded");
	});
});
