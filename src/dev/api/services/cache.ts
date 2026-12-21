import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import type { CachedPage, CacheMetadata } from "./cache-types.js";

/** Gets the system-appropriate cache directory based on the current platform */
function getSystemCacheDir(): string {
	const platform = os.platform();
	const homeDir = os.homedir();

	switch (platform) {
		case "darwin":
			return path.join(homeDir, "Library", "Caches");
		case "win32":
			return process.env.LOCALAPPDATA || path.join(homeDir, "AppData", "Local");
		default:
			return process.env.XDG_CACHE_HOME || path.join(homeDir, ".cache");
	}
}

/** Directory where all cache files are stored */
const CACHE_DIR = path.join(getSystemCacheDir(), "dominion-strategy-wiki");

/** Path to the cache metadata JSON file */
const META_FILE = path.join(CACHE_DIR, "meta.json");

/** Number of days before cache entries expire */
const CACHE_EXPIRY_DAYS = 7;

/** Extension used for cached images whose URL has no recognizable extension */
const FALLBACK_IMAGE_EXTENSION = "bin";

/** Derives an image file extension from a URL, falling back to .bin when the URL has none */
function getImageFileExtension(url: string): string {
	const urlParts = url.split(".");
	return urlParts.length > 1 ? urlParts[urlParts.length - 1] : FALLBACK_IMAGE_EXTENSION;
}

/** Service for caching wiki pages and assets to disk */
class CacheService {
	private meta: CacheMetadata | null = null;

	/**
	 * Initializes the cache service by creating necessary directories and
	 * loading metadata, backfilling the images map for caches created
	 * before image caching existed
	 * @throws Error if cache initialization fails
	 */
	async init(): Promise<void> {
		await fs.mkdir(CACHE_DIR, { recursive: true });
		await fs.mkdir(path.join(CACHE_DIR, "html"), { recursive: true });
		await fs.mkdir(path.join(CACHE_DIR, "images"), { recursive: true });

		try {
			const metaContent = await fs.readFile(META_FILE, "utf8");
			this.meta = JSON.parse(metaContent);
			if (this.meta && !this.meta.images) {
				this.meta.images = {};
				await this.saveMeta();
			}
		} catch (_error) {
			this.meta = { pages: {}, images: {}, created: new Date().toISOString() };
			await this.saveMeta();
		}
	}

	/**
	 * Saves the current cache metadata to disk
	 * @private
	 */
	private async saveMeta(): Promise<void> {
		await fs.writeFile(META_FILE, JSON.stringify(this.meta, null, 2));
	}

	/**
	 * Generates a filesystem-safe cache key from a URL
	 * @param url - The URL to generate a key for
	 * @returns A filesystem-safe string that can be used as a filename
	 * @private
	 */
	private generateCacheKey(url: string): string {
		return url.replace(/[^a-zA-Z0-9]/g, "_");
	}

	/**
	 * Checks if a cache entry has expired based on its timestamp
	 * @param timestamp - ISO timestamp string of when the entry was cached
	 * @returns True if the entry has expired, false otherwise
	 * @private
	 */
	private isExpired(timestamp: string): boolean {
		const expiry = new Date(timestamp);
		expiry.setDate(expiry.getDate() + CACHE_EXPIRY_DAYS);
		return new Date() > expiry;
	}

	/**
	 * Retrieves a cached page by URL if it exists and hasn't expired
	 * @param url - The URL of the page to retrieve from cache
	 * @returns The cached page data or null if not found or expired
	 */
	async getPageCache(url: string): Promise<CachedPage | null> {
		const key = this.generateCacheKey(url);
		const cacheInfo = this.meta?.pages[key];
		if (!cacheInfo || this.isExpired(cacheInfo.timestamp)) return null;

		try {
			const filePath = path.join(CACHE_DIR, "html", `${key}.html`);
			const content = await fs.readFile(filePath, "utf8");
			return { content, timestamp: cacheInfo.timestamp, url: cacheInfo.url };
		} catch (_error) {
			return null;
		}
	}

	/**
	 * Stores a page in the cache with the given URL and content
	 * @param url - The URL of the page to cache
	 * @param content - The HTML content to cache
	 * @returns Object containing the cache key and timestamp
	 * @throws Error if caching fails
	 */
	async setPageCache(url: string, content: string): Promise<{ key: string; timestamp: string }> {
		const key = this.generateCacheKey(url);
		const filePath = path.join(CACHE_DIR, "html", `${key}.html`);
		const timestamp = new Date().toISOString();
		await fs.writeFile(filePath, content, "utf8");

		if (this.meta) this.meta.pages[key] = { url, timestamp, size: content.length };
		await this.saveMeta();

		return { key, timestamp };
	}

	/**
	 * Retrieves a cached image by URL if it exists and hasn't expired
	 * @param url - The URL of the image to retrieve from cache
	 * @returns The image file path or null if not found or expired
	 */
	async getImageCache(url: string): Promise<string | null> {
		const key = this.generateCacheKey(url);
		const cacheInfo = this.meta?.images[key];
		if (!cacheInfo || this.isExpired(cacheInfo.timestamp)) return null;

		try {
			const filePath = path.join(CACHE_DIR, "images", `${key}.${getImageFileExtension(url)}`);
			await fs.access(filePath);
			return filePath;
		} catch (_error) {
			return null;
		}
	}

	/**
	 * Stores an image in the cache with the given URL and binary data
	 * @param url - The URL of the image to cache
	 * @param data - The binary image data
	 * @returns Object containing the cache key and timestamp
	 * @throws Error if caching fails
	 */
	async setImageCache(url: string, data: Buffer): Promise<{ key: string; timestamp: string; filePath: string }> {
		const key = this.generateCacheKey(url);
		const filePath = path.join(CACHE_DIR, "images", `${key}.${getImageFileExtension(url)}`);

		const timestamp = new Date().toISOString();
		await fs.writeFile(filePath, data);

		if (this.meta) this.meta.images[key] = { url, timestamp, size: data.length };
		await this.saveMeta();

		return { key, timestamp, filePath };
	}
}

export default new CacheService();
