import type { WikiPageData } from "./types";

/** Base URL for API endpoints */
const API_BASE = "/api";

/** Name of the header the sandbox forwards to the wiki to bypass Anubis */
const WIKI_CLIENT_HEADER_NAME = "Dominion-Wiki-Client";

/** Makes a GET request to the API and returns typed data */
async function apiGet<T>(endpoint: string, headers?: Record<string, string>): Promise<T> {
	const response = await fetch(`${API_BASE}${endpoint}`, { headers });
	if (!response.ok) {
		const error = await response.json().catch(() => ({ error: "Network error" }));
		throw new Error(error.error || `HTTP ${response.status}`);
	}
	const result = await response.json();
	if (!result.success) {
		throw new Error(result.error || "API error");
	}
	return result.data;
}

/** Fetches all available card sets */
export async function getCardSets(): Promise<string[]> {
	return apiGet<string[]>("/card-sets");
}

/** Fetches processed wiki page data for a card set, sending the client header when set */
export async function getWikiPage(setId: string, forceRefresh: boolean, clientHeader?: string): Promise<WikiPageData> {
	const query = forceRefresh ? "?refresh=true" : "";
	const headers = clientHeader ? { [WIKI_CLIENT_HEADER_NAME]: clientHeader } : undefined;
	return apiGet<WikiPageData>(`/wiki/${setId}${query}`, headers);
}
