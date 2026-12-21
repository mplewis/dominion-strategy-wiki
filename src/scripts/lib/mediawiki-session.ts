import type { AxiosResponse } from "axios";
import * as axios from "axios";
import type { MediaWikiConfig, MediaWikiSession } from "./mediawiki-types.js";
import { wikiClientHeaders } from "./wiki-client.js";

/** Maximum number of login attempts, covering the extra round-trip that NeedToken responses require */
const MAX_LOGIN_ATTEMPTS = 2;

/** Outcome reported by the MediaWiki login action for a single attempt */
interface LoginOutcome {
	result: string | undefined;
	reason: string;
}

/** Extract and store cookies from response headers */
function storeCookies(response: AxiosResponse, session: MediaWikiSession): void {
	const setCookieHeaders = response.headers["set-cookie"];
	if (setCookieHeaders) {
		for (const cookie of setCookieHeaders as string[]) {
			const cookiePart = cookie.split(";")[0];
			session.cookies.push(cookiePart);
		}
	}
}

/** Get cookie header string for requests */
export function getCookieHeader(session: MediaWikiSession): string {
	return session.cookies.join("; ");
}

/** Create a new MediaWiki session */
export function createSession(): MediaWikiSession {
	return {
		cookies: [],
		editToken: null,
	};
}

/** Perform a single login attempt and report the outcome the wiki returned */
async function requestLogin(config: MediaWikiConfig, session: MediaWikiSession): Promise<LoginOutcome> {
	const apiUrl = `${config.baseUrl}/api.php`;

	const tokenResponse = await axios.get(apiUrl, {
		params: { action: "query", meta: "tokens", type: "login", format: "json" },
		headers: wikiClientHeaders(),
	});
	storeCookies(tokenResponse, session);
	const loginToken = tokenResponse.data.query.tokens.logintoken;

	const loginData = new URLSearchParams({
		action: "login",
		lgname: config.username,
		lgpassword: config.password,
		lgtoken: loginToken,
		format: "json",
	});

	const loginResponse = await axios.post(apiUrl, loginData, {
		headers: {
			...wikiClientHeaders(),
			Cookie: getCookieHeader(session),
			"Content-Type": "application/x-www-form-urlencoded",
		},
	});
	storeCookies(loginResponse, session);

	return {
		result: loginResponse.data?.login?.result,
		reason: loginResponse.data?.login?.reason || "Unknown error",
	};
}

/** Login to MediaWiki, retrying at most once when the wiki requests a fresh token */
export async function login(config: MediaWikiConfig, session: MediaWikiSession): Promise<void> {
	let outcome = await requestLogin(config, session);
	let attempts = 1;
	while (outcome.result === "NeedToken" && attempts < MAX_LOGIN_ATTEMPTS) {
		outcome = await requestLogin(config, session);
		attempts++;
	}
	if (outcome.result !== "Success") {
		throw new Error(`MediaWiki login failed: ${outcome.result} - ${outcome.reason}`);
	}
}

/** Get CSRF token for editing */
export async function getEditToken(config: MediaWikiConfig, session: MediaWikiSession): Promise<void> {
	const apiUrl = `${config.baseUrl}/api.php`;
	const response = await axios.get(apiUrl, {
		params: { action: "query", meta: "tokens", format: "json" },
		headers: { ...wikiClientHeaders(), Cookie: getCookieHeader(session) },
	});
	session.editToken = response.data.query.tokens.csrftoken || null;
	if (!session.editToken) {
		throw new Error("Failed to obtain CSRF token");
	}
}
