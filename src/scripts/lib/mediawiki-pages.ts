import * as axios from "axios";
import { getCookieHeader } from "./mediawiki-session.js";
import type { MediaWikiConfig, MediaWikiSession } from "./mediawiki-types.js";
import { assertNotChallengePage, wikiClientHeaders } from "./wiki-client.js";

/** Repository URL appended to every edit summary */
const REPO_URL = "https://github.com/mplewis/dominion-strategy-wiki";

/** Get the current git commit hash */
function getGitCommitHash(): string {
	return process.env.GITHUB_SHA || "unknown";
}

/** Get the commit message title (first line only) */
function getCommitMessage(): string {
	const fullMessage = process.env.GITHUB_EVENT_HEAD_COMMIT_MESSAGE || "Unknown commit";
	return fullMessage.split("\n")[0];
}

/** Get the actor/author */
function getActor(): string {
	return process.env.GITHUB_ACTOR || "unknown";
}

/** Build the edit summary describing the change and its originating commit */
function buildEditSummary(summary?: string): string {
	const commitSuffix = `${getCommitMessage()} by @${getActor()} - ${REPO_URL}/commit/${getGitCommitHash()}`;
	return summary ? `${summary} - ${commitSuffix}` : commitSuffix;
}

/** Get the content of a MediaWiki page */
export async function getPageContent(config: MediaWikiConfig, title: string): Promise<string> {
	const url = `${config.baseUrl}/index.php?title=${encodeURIComponent(title)}&action=raw`;
	const response = await axios.get(url, { headers: wikiClientHeaders() });
	assertNotChallengePage(response.data);
	return response.data;
}

/** Update a MediaWiki page with new content */
export async function updatePage(
	config: MediaWikiConfig,
	session: MediaWikiSession,
	title: string,
	content: string,
	summary?: string,
): Promise<{ result: string }> {
	const apiUrl = `${config.baseUrl}/api.php`;

	const editData = new URLSearchParams({
		action: "edit",
		title: title,
		text: content,
		token: session.editToken || "",
		summary: buildEditSummary(summary),
		format: "json",
	});

	const response = await axios.post(apiUrl, editData, {
		headers: {
			...wikiClientHeaders(),
			Cookie: getCookieHeader(session),
			"Content-Type": "application/x-www-form-urlencoded",
		},
	});

	if (response.data.edit && response.data.edit.result === "Success") {
		return response.data.edit;
	}
	throw new Error(`Edit failed: ${JSON.stringify(response.data)}`);
}

/** Check if the provided content equals the current page content */
export async function checkContent(config: MediaWikiConfig, title: string, content: string): Promise<boolean> {
	const currentContent = await getPageContent(config, title);
	return currentContent.trim() === content.trim();
}
