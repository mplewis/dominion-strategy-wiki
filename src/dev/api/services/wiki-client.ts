/** Name of the header the wiki's Anubis policy honors for known clients */
export const WIKI_CLIENT_HEADER_NAME = "Dominion-Wiki-Client";

/** Environment variable holding the header value as a server-side fallback */
const WIKI_CLIENT_ENV_VAR = "DOMINION_WIKI_CLIENT";

/** Markers that identify an Anubis bot-challenge interstitial */
const CHALLENGE_PATTERN = /anubis|not a bot/i;

/** Error shown when the wiki answers with a challenge page instead of content */
const CHALLENGE_ERROR =
	"Wiki answered with an Anubis bot-challenge page. Set the Dominion-Wiki-Client header in the sandbox navigation bar, or set DOMINION_WIKI_CLIENT in the environment.";

/** Resolves the header value: the explicit one first, the environment as fallback */
function resolveWikiClientValue(explicit?: string): string | undefined {
	const candidate = explicit ?? process.env[WIKI_CLIENT_ENV_VAR];
	return candidate ? candidate.trim() : undefined;
}

/** Builds the extra headers for wiki-bound requests; empty when no value is configured */
export function resolveWikiClientHeaders(explicit?: string): Record<string, string> {
	const value = resolveWikiClientValue(explicit);
	return value ? { [WIKI_CLIENT_HEADER_NAME]: value } : {};
}

/** Reports whether content is an Anubis bot-challenge interstitial */
export function isChallengePage(content: string): boolean {
	return CHALLENGE_PATTERN.test(content);
}

/** Throws the actionable Anubis error when content is a challenge page */
export function assertNotChallengePage(content: string): void {
	if (isChallengePage(content)) throw new Error(CHALLENGE_ERROR);
}
