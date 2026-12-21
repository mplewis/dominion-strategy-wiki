import * as cheerio from "cheerio";
import { WIKI_URL } from "./card-sets.js";
import { renderTemplate } from "./templates.js";

/** Selector matching every heading element searchable during extraction */
const HEADING_SELECTOR = "h1, h2, h3, h4, h5, h6";

/** Finds the first heading whose text introduces a Cards gallery section */
function findGalleryHeading($: cheerio.CheerioAPI) {
	return $(HEADING_SELECTOR)
		.filter((_i, el) => {
			const text = $(el).text().trim();
			return text.includes("Cards gallery") || text.includes("Card gallery");
		})
		.first();
}

/** Cheerio selection type for heading elements located during extraction */
type HeadingSelection = ReturnType<typeof findGalleryHeading>;

/** Derives the numeric heading level (1-6) from a heading element's tag name */
function getHeadingLevel(heading: HeadingSelection): number {
	const tagName = heading.prop("tagName")?.toLowerCase();
	if (!tagName) {
		throw new Error("Could not determine heading tag name");
	}
	return parseInt(tagName.substring(1), 10);
}

/** Finds the next heading at or above the given level that terminates the section */
function findSectionEndHeading($: cheerio.CheerioAPI, galleryHeading: HeadingSelection, headingLevel: number) {
	return galleryHeading
		.nextAll(HEADING_SELECTOR)
		.filter((_i, el) => {
			const tagName = $(el).prop("tagName")?.toLowerCase();
			if (!tagName) return false;
			const level = parseInt(tagName.substring(1), 10);
			return level <= headingLevel;
		})
		.first();
}

/** Collects the gallery heading and its following elements, excluding the ending heading */
function collectSectionHtml(galleryHeading: HeadingSelection, sectionEndHeading: HeadingSelection): string {
	let content = galleryHeading.prop("outerHTML") || "";
	let currentElement = galleryHeading.next();

	while (currentElement.length > 0) {
		if (sectionEndHeading.length > 0 && currentElement.is(sectionEndHeading)) {
			break;
		}
		content += currentElement.prop("outerHTML") || "";
		currentElement = currentElement.next();
	}

	return content;
}

/** Rewrites image URLs so wiki-relative paths resolve directly against the wiki */
function rewriteImageUrls($content: cheerio.CheerioAPI): void {
	$content("img").each((_i, img) => {
		const $img = $content(img);
		const src = $img.attr("src");
		if (!src?.startsWith("/images/")) {
			$img.attr("src", `${WIKI_URL}${src}`);
		}
	});
}

/** Rewrites wiki-relative link URLs to absolute wiki URLs */
function rewriteLinkUrls($content: cheerio.CheerioAPI): void {
	$content("a").each((_i, link) => {
		const $link = $content(link);
		const href = $link.attr("href");
		if (href?.startsWith("/")) {
			$link.attr("href", `${WIKI_URL}${href}`);
		}
	});
}

/** Extracts the raw Cards gallery section and rewrites its relative URLs */
function extractGalleryHtml(htmlContent: string): string {
	const $ = cheerio.load(htmlContent);

	const galleryHeading = findGalleryHeading($);
	if (galleryHeading.length === 0) {
		throw new Error("Cards gallery section not found in wiki page");
	}
	const headingLevel = getHeadingLevel(galleryHeading);
	const sectionEndHeading = findSectionEndHeading($, galleryHeading, headingLevel);
	const sectionHtml = collectSectionHtml(galleryHeading, sectionEndHeading);

	const $content = cheerio.load(`<div>${sectionHtml}</div>`);
	rewriteImageUrls($content);
	rewriteLinkUrls($content);
	return $content("div").html() || "";
}

/** Extracts the full page body content from the #content div */
export async function extractPageBodySection(htmlContent: string): Promise<string> {
	const $ = cheerio.load(htmlContent);

	const contentDiv = $("#content");
	if (contentDiv.length === 0) {
		throw new Error("Content section (#content) not found in wiki page");
	}

	return renderTemplate("page-content.html", { CONTENT: contentDiv.html() ?? "" });
}

/** Extracts only the "Cards gallery" section from wiki HTML content */
export async function extractCardsGallerySection(htmlContent: string): Promise<string> {
	return renderTemplate("cards-gallery.html", { CONTENT: extractGalleryHtml(htmlContent) });
}
