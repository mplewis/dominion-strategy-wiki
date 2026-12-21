/** Name of the header the wiki's Anubis policy honors for known clients */
export const WIKI_CLIENT_HEADER_NAME = "Dominion-Wiki-Client";

/** Environment variable holding the header value for scripts and CI */
const WIKI_CLIENT_ENV_VAR = "DOMINION_WIKI_CLIENT";

/** Markers that identify an Anubis bot-challenge interstitial */
const CHALLENGE_PATTERN = /anubis|not a bot/i;

/** Error shown when the wiki answers with a challenge page instead of content */
const CHALLENGE_ERROR =
	"Wiki answered with an Anubis bot-challenge page. Set the DOMINION_WIKI_CLIENT environment variable to the Dominion-Wiki-Client header value (1Password item: Dominion Strategy Wiki skip-Anubis header).";

/** Builds the extra headers for wiki-bound requests; empty when no value is configured */
export function wikiClientHeaders(): Record<string, string> {
	const value = process.env[WIKI_CLIENT_ENV_VAR];
	return value ? { [WIKI_CLIENT_HEADER_NAME]: value.trim() } : {};
}

/** Reports whether content is an Anubis bot-challenge interstitial */
export function isChallengePage(content: string): boolean {
	return CHALLENGE_PATTERN.test(content);
}

/** Throws the actionable Anubis error when content is a challenge page */
export function assertNotChallengePage(content: string): void {
	if (isChallengePage(content)) throw new Error(CHALLENGE_ERROR);
}
