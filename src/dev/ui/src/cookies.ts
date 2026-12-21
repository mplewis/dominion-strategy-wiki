/** Cookie name for storing the last selected card set */
export const SELECTED_SET_COOKIE = "dominion_selected_set";

/** Gets a cookie value by name */
export const getCookie = (name: string): string | null => {
	const value = `; ${document.cookie}`;
	const parts = value.split(`; ${name}=`);
	if (parts.length === 2) {
		return parts.pop()?.split(";").shift() || null;
	}
	return null;
};

/** Sets a cookie with the given name, value, and optional expiry days */
export const setCookie = (name: string, value: string, days = 30): void => {
	const expires = new Date();
	expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
	const cookieString = `${name}=${value};expires=${expires.toUTCString()};path=/`;
	// biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API not widely supported yet
	document.cookie = cookieString;
};
