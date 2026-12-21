import "dotenv/config";
import * as fs from "node:fs";
import * as path from "node:path";
import { log } from "../logging.js";
import {
	addToFeaturedArticlesList,
	getAvailableArticles,
	getCurrentDate,
	loadArticleContent,
	parseListOfFeaturedArticles,
	selectRandomUnfeaturedArticle,
} from "./lib/featured-article.js";
import {
	checkContent,
	createSession,
	getEditToken,
	getPageContent,
	getTemplateTypeForComponent,
	login,
	type MediaWikiConfig,
	type MediaWikiSession,
	queryComponentType,
	updatePage,
} from "./lib/mediawiki";

export {
	addToFeaturedArticlesList,
	getAvailableArticles,
	getCurrentDate,
	normalizeArticleName,
	parseListOfFeaturedArticles,
	selectRandomUnfeaturedArticle,
} from "./lib/featured-article.js";

/** Base URL of the Dominion strategy wiki */
const MEDIAWIKI_BASE_URL = "https://wiki.dominionstrategy.com";
/** Wiki page holding the featured article template */
const FEATURED_ARTICLE_TEMPLATE = "Template:Featured_article";
/** Wiki page listing every article that has been featured */
const FEATURED_ARTICLES_LIST = "List_of_Featured_Articles";

/** Get a required environment variable, throwing an error if it's not set */
function mustEnv(key: string): string {
	const value = process.env[key];
	if (!value) {
		throw new Error(`Environment variable ${key} is required but not set`);
	}
	return value;
}

/** Parse command line arguments */
function parseArgs(): { articlesDir: string; dryRun: boolean } {
	const args = process.argv.slice(2);
	const dryRun = !args.includes("--confirm-edit");
	const articlesDir = args.find((arg) => !arg.startsWith("--")) || "data/card-summaries/articles";
	return { articlesDir, dryRun };
}

/** The chosen article and every pending wiki change derived from it */
interface FeaturedArticlePlan {
	article: string;
	articleContent: string;
	templateType: string;
	date: string;
	updatedListContent: string;
	templateNeedsUpdate: boolean;
	listNeedsUpdate: boolean;
}

/** Build the MediaWiki connection config, requiring credentials unless this is a dry run */
function buildConfig(dryRun: boolean): MediaWikiConfig {
	return {
		baseUrl: MEDIAWIKI_BASE_URL,
		username: dryRun ? "" : mustEnv("MEDIAWIKI_USERNAME"),
		password: dryRun ? "" : mustEnv("MEDIAWIKI_PASSWORD"),
	};
}

/** Gather the featured list, pick the next article, and compute the pending wiki changes */
async function buildUpdatePlan(config: MediaWikiConfig, articlesPath: string): Promise<FeaturedArticlePlan> {
	const featuredListContent = await getPageContent(config, FEATURED_ARTICLES_LIST);
	const featuredArticles = parseListOfFeaturedArticles(featuredListContent);
	log.info({ count: featuredArticles.length }, "Found featured articles");

	const availableArticles = getAvailableArticles(articlesPath);
	log.info({ count: availableArticles.length }, "Found available articles");

	const article = selectRandomUnfeaturedArticle(availableArticles, featuredArticles);
	log.info({ article }, "Selected next featured article");

	const articleContent = loadArticleContent(articlesPath, article);
	log.info({ length: articleContent.length }, "Loaded article content");

	const date = getCurrentDate();
	const types = await queryComponentType(config, article);
	const templateType = getTemplateTypeForComponent(types);
	const updatedListContent = await addToFeaturedArticlesList(featuredListContent, article, date, templateType);

	return {
		article,
		articleContent,
		templateType,
		date,
		updatedListContent,
		templateNeedsUpdate: !(await checkContent(config, FEATURED_ARTICLE_TEMPLATE, articleContent)),
		listNeedsUpdate: !(await checkContent(config, FEATURED_ARTICLES_LIST, updatedListContent)),
	};
}

/** Log the changes a confirmed run would make, without editing the wiki */
function reportDryRun(plan: FeaturedArticlePlan): void {
	log.info("DRY RUN MODE - No changes will be made (use --confirm-edit to actually update the wiki)");
	log.info(
		{ templateNeedsUpdate: plan.templateNeedsUpdate, listNeedsUpdate: plan.listNeedsUpdate },
		"Would update pages",
	);
	log.info({ article: plan.article }, "Would feature article");
	log.info("New featured article content:");
	log.info(plan.articleContent);
	log.info(
		{ value: `{{${plan.templateType}|${plan.article}}} || ${plan.date}` },
		"Would add to featured articles list",
	);
}

/** Log in and apply the pending template and list updates to the wiki */
async function applyWikiUpdates(config: MediaWikiConfig, plan: FeaturedArticlePlan): Promise<void> {
	log.info("Authenticating with MediaWiki");
	const session: MediaWikiSession = createSession();
	await login(config, session);
	await getEditToken(config, session);

	if (plan.templateNeedsUpdate) {
		log.info("Updating featured article template");
		await updatePage(
			config,
			session,
			FEATURED_ARTICLE_TEMPLATE,
			plan.articleContent,
			`Update featured article to ${plan.article}`,
		);
		log.info("Featured article template updated successfully");
	}

	if (plan.listNeedsUpdate) {
		log.info("Updating featured articles list");
		await updatePage(
			config,
			session,
			FEATURED_ARTICLES_LIST,
			plan.updatedListContent,
			`Add ${plan.article} to featured articles list`,
		);
		log.info("Featured articles list updated successfully");
	}
}

/** Pick the next featured article and update the wiki, unless run as a dry run */
async function main(): Promise<void> {
	const { articlesDir, dryRun } = parseArgs();
	const articlesPath = path.resolve(articlesDir);

	log.info({ articlesPath, dryRun }, "Starting featured article update");

	if (!fs.existsSync(articlesPath)) {
		throw new Error(`Articles directory not found: ${articlesPath}`);
	}

	const config = buildConfig(dryRun);
	const plan = await buildUpdatePlan(config, articlesPath);

	if (dryRun) {
		reportDryRun(plan);
		return;
	}

	if (!plan.templateNeedsUpdate && !plan.listNeedsUpdate) {
		log.info("No changes needed, both pages are already up to date");
		return;
	}

	await applyWikiUpdates(config, plan);
	log.info({ article: plan.article }, "Featured article update completed successfully");
}

if (require.main === module) main();
