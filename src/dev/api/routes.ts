import type express from "express";
import type { Request, Response } from "express";

import { log } from "../../logging.js";
import cacheService from "./services/cache.js";
import { processWikiPage } from "./services/injector.js";
import { CARD_SETS, getWikiPageBySetId } from "./services/scraper.js";
import { WIKI_CLIENT_HEADER_NAME } from "./services/wiki-client.js";

/** Handles requests for the available card set names */
function handleCardSetsRequest(_req: Request, res: Response): void {
	res.json({ success: true, data: Object.keys(CARD_SETS) });
}

/** Handles requests for a card set's processed wiki page HTML */
async function handleWikiPageRequest(req: Request, res: Response): Promise<void> {
	try {
		const { setId } = req.params;
		const forceRefresh = req.query.refresh === "true";
		const clientHeader = req.get(WIKI_CLIENT_HEADER_NAME) ?? undefined;
		const cardSet = CARD_SETS[setId];
		if (!cardSet) throw new Error(`Unknown card set: ${setId}`);
		const pageData = await getWikiPageBySetId(setId, cardSet.extract, forceRefresh, clientHeader);
		const html = await processWikiPage(pageData.content, forceRefresh, clientHeader);
		res.json({ success: true, data: { html } });
	} catch (error) {
		log.error({ error: error.message }, "Error processing wiki page");
		res.status(500).json({ success: false, error: error.message });
	}
}

/** Handles requests for wiki images, serving them through the disk cache */
async function handleImageProxyRequest(req: Request, res: Response): Promise<void> {
	try {
		const wikiImageUrl = `https://wiki.dominionstrategy.com${req.path}`;

		const cachedImagePath = await cacheService.getImageCache(wikiImageUrl);
		if (cachedImagePath) return res.sendFile(cachedImagePath);

		log.info({ url: wikiImageUrl }, "Fetching image from MediaWiki");
		const response = await fetch(wikiImageUrl);
		if (!response.ok) {
			return res.status(response.status).json({
				success: false,
				error: `Failed to fetch image: ${response.statusText}`,
			});
		}

		const imageBuffer = Buffer.from(await response.arrayBuffer());
		const contentType = response.headers.get("content-type") || "application/octet-stream";
		await cacheService.setImageCache(wikiImageUrl, imageBuffer);
		log.info({ url: wikiImageUrl, size: imageBuffer.length }, "Cached image");

		res.set("Content-Type", contentType);
		res.send(imageBuffer);
	} catch (error) {
		log.error({ error: error.message, path: req.path }, "Error proxying image");
		res.status(500).json({ success: false, error: error.message });
	}
}

/**
 * Mounts all API routes on the provided Express application
 * @param app - Express application instance to mount routes on
 */
export function mountRoutes(app: express.Application) {
	app.get("/api/card-sets", handleCardSetsRequest);
	app.get("/api/wiki/:setId", handleWikiPageRequest);
	app.get("/images/*", handleImageProxyRequest);
}
