import { useCallback, useEffect, useState } from "react";
import { getCardSets } from "../api";
import { getCookie, SELECTED_SET_COOKIE, setCookie } from "../cookies";

/** Return shape of the useCardSets hook */
interface UseCardSetsReturn {
	/** Available card set display names */
	cardSets: string[];
	/** Currently selected card set display name, or empty before load */
	selectedSet: string;
	/** Selects a card set, persisting the choice in a cookie */
	setSelectedSet: (setId: string) => void;
	/** Load error message, or empty when loading succeeded */
	error: string;
}

/** Loads the card set catalog on mount and tracks the selected set, restored from a cookie */
export const useCardSets = (): UseCardSetsReturn => {
	const [cardSets, setCardSets] = useState<string[]>([]);
	const [selectedSet, setSelectedSetState] = useState<string>("");
	const [error, setError] = useState<string>("");

	const setSelectedSet = (setId: string) => {
		setSelectedSetState(setId);
		setCookie(SELECTED_SET_COOKIE, setId);
	};

	const loadCardSets = useCallback(async () => {
		try {
			const sets = await getCardSets();
			setCardSets(sets);

			const savedSet = getCookie(SELECTED_SET_COOKIE);
			if (savedSet && sets.some((set) => set === savedSet)) {
				setSelectedSetState(savedSet);
			} else if (sets.length > 0) {
				setSelectedSetState(sets[0]);
			}
		} catch (err) {
			setError(`Failed to load card sets: ${err instanceof Error ? err.message : String(err)}`);
		}
	}, []);

	useEffect(() => {
		loadCardSets();
	}, [loadCardSets]);

	return { cardSets, selectedSet, setSelectedSet, error };
};
