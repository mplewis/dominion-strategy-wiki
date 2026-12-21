/** Connection settings for talking to a MediaWiki installation */
export interface MediaWikiConfig {
	baseUrl: string;
	username: string;
	password: string;
}

/** Authenticated MediaWiki session: accumulated cookies plus the CSRF edit token */
export interface MediaWikiSession {
	cookies: string[];
	editToken: string | null;
}

/** Component types reported by a cargo query for a card or card-like page */
export interface CargoQueryResult {
	name: string;
	types: string[];
}
