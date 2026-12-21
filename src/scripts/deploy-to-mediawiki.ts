import "dotenv/config";
import * as fs from "node:fs";
import { log } from "../logging.js";
import {
	checkContent,
	createSession,
	getEditToken,
	getPageContent,
	login,
	type MediaWikiConfig,
	type MediaWikiSession,
	updatePage,
} from "./lib/mediawiki";

/** Base URL of the Dominion strategy wiki */
const MEDIAWIKI_BASE_URL = "https://wiki.dominionstrategy.com";
/** MediaWiki page that hosts the compiled gadget script */
const TARGET_PAGE_NAME = "MediaWiki:Common.js";
/** Maximum length of content previews included in verification logs */
const MAX_PREVIEW_LENGTH = 500;
/** Path of the compiled browser script to deploy */
const COMPILED_JS_PATH = "dist/common.js";
/** Raw view URL of the target page, used when checking current content */
const VERIFY_CONTENT_URL = `${MEDIAWIKI_BASE_URL}/index.php?title=${TARGET_PAGE_NAME}&action=raw`;

/** Get a required environment variable, throwing an error if it's not set */
function mustEnv(key: string): string {
	const value = process.env[key];
	if (!value) {
		throw new Error(`Environment variable ${key} is required but not set`);
	}
	return value;
}

/** MediaWiki username, required because deployment always edits the live page */
const MEDIAWIKI_USERNAME = mustEnv("MEDIAWIKI_USERNAME");
/** MediaWiki password, required because deployment always edits the live page */
const MEDIAWIKI_PASSWORD = mustEnv("MEDIAWIKI_PASSWORD");

/** MediaWiki connection config built from the required environment credentials */
const config: MediaWikiConfig = {
	baseUrl: MEDIAWIKI_BASE_URL,
	username: MEDIAWIKI_USERNAME,
	password: MEDIAWIKI_PASSWORD,
};

/** Create a preview snippet of a string, truncating if necessary */
function snipPreview(s: string): string {
	return s.substring(0, MAX_PREVIEW_LENGTH) + (s.length > MAX_PREVIEW_LENGTH ? "…" : "");
}

/** Log in to MediaWiki and obtain an edit token for the session */
async function authenticate(config: MediaWikiConfig, session: MediaWikiSession): Promise<void> {
	log.info({ apiUrl: `${config.baseUrl}/api.php`, username: config.username }, "Logging in to MediaWiki");
	try {
		await login(config, session);
	} catch (error) {
		log.error({ error }, "Login failed");
		throw error;
	}
	log.info("Login successful");
	log.info("Getting edit token");
	await getEditToken(config, session);
	log.info("Edit token obtained");
}

/** Fetch the current content of the target page */
async function fetchCurrentContent(config: MediaWikiConfig): Promise<string> {
	log.info({ url: VERIFY_CONTENT_URL }, "Checking current page content");
	return getPageContent(config, TARGET_PAGE_NAME);
}

/** Verify the page content matches what we uploaded */
async function verifyContent(config: MediaWikiConfig, expectedContent: string): Promise<boolean> {
	log.info("Verifying uploaded content");
	const currentContent = await fetchCurrentContent(config);
	if (currentContent.trim() !== expectedContent.trim()) {
		log.error(
			{
				expectedLength: expectedContent.length,
				actualLength: currentContent.length,
				expectedPreview: snipPreview(expectedContent),
				actualPreview: snipPreview(currentContent),
			},
			"Content verification failed",
		);
		return false;
	}

	log.info("Content verification successful");
	return true;
}

/** Deploy the compiled script to the wiki, skipping when the page is already current */
async function main(): Promise<void> {
	const jsContent = fs.readFileSync(COMPILED_JS_PATH, "utf8");
	log.info({ path: COMPILED_JS_PATH, contentLength: jsContent.length }, "Loaded JavaScript content");

	log.info({ url: VERIFY_CONTENT_URL }, "Checking current page content");
	const identical = await checkContent(config, TARGET_PAGE_NAME, jsContent);
	if (identical) {
		log.info("No changes detected, skipping deployment");
		return;
	}

	const session: MediaWikiSession = createSession();
	await authenticate(config, session);

	log.info({ page: TARGET_PAGE_NAME, contentLength: jsContent.length }, "Updating page");
	await updatePage(config, session, TARGET_PAGE_NAME, jsContent);
	log.info("Page updated successfully");

	const verified = await verifyContent(config, jsContent);
	if (!verified) process.exit(1);
	log.info("Deployment completed successfully");
}

main();
