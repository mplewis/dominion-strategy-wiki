import { useCallback, useState } from "react";

/** localStorage key persisting the Dominion-Wiki-Client header value */
const STORAGE_KEY = "dominion_wiki_client_header";

/** Return shape of the useWikiClientHeader hook */
interface UseWikiClientHeaderReturn {
	/** Current header value, or empty string when unset */
	clientHeader: string;
	/** Persists a new header value to localStorage and state */
	setClientHeader: (value: string) => void;
}

/** Loads the persisted header value, or empty string when never set or storage is unavailable */
function loadStoredHeader(): string {
	try {
		return window.localStorage.getItem(STORAGE_KEY) ?? "";
	} catch {
		return "";
	}
}

/** Holds the Dominion-Wiki-Client header value, persisted in localStorage */
export const useWikiClientHeader = (): UseWikiClientHeaderReturn => {
	const [clientHeader, setClientHeaderState] = useState<string>(loadStoredHeader);

	const setClientHeader = useCallback((value: string) => {
		const trimmed = value.trim();
		setClientHeaderState(trimmed);
		try {
			window.localStorage.setItem(STORAGE_KEY, trimmed);
		} catch {}
	}, []);

	return { clientHeader, setClientHeader };
};
