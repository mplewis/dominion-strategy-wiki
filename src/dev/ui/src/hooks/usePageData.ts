import { useCallback, useEffect, useState } from "react";
import { getWikiPage } from "../api";
import type { WikiPageData } from "../types";

/** Return shape of the usePageData hook */
interface UsePageDataReturn {
	/** Loaded wiki page data, or null before the first successful load */
	pageData: WikiPageData | null;
	/** Whether a load is currently in flight */
	loading: boolean;
	/** Load error message, or empty when loading succeeded */
	error: string;
	/** Reloads the page data, bypassing the server-side cache */
	refresh: () => void;
}

/** Loads the processed wiki page for the selected card set, reloading when the selection or client header changes */
export const usePageData = (selectedSet: string, clientHeader: string): UsePageDataReturn => {
	const [pageData, setPageData] = useState<WikiPageData | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string>("");

	const loadPageData = useCallback(
		async (forceRefresh = false) => {
			if (!selectedSet) return;

			setLoading(true);
			setError("");

			try {
				const processed = await getWikiPage(selectedSet, forceRefresh, clientHeader || undefined);
				setPageData(processed);
			} catch (err) {
				setError(`Failed to load page data: ${err instanceof Error ? err.message : String(err)}`);
			} finally {
				setLoading(false);
			}
		},
		[selectedSet, clientHeader],
	);

	useEffect(() => {
		if (selectedSet) {
			loadPageData();
		}
	}, [selectedSet, loadPageData]);

	const refresh = useCallback(() => {
		loadPageData(true);
	}, [loadPageData]);

	return { pageData, loading, error, refresh };
};
