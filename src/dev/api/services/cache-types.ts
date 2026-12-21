/** Base cache entry information stored in metadata */
export interface CacheEntry {
	/** Original URL of the cached resource */
	url: string;
	/** ISO timestamp of when the resource was cached */
	timestamp: string;
	/** Size of the cached content in bytes */
	size: number;
}

/** Internal metadata structure stored in the cache's meta.json file */
export interface CacheMetadata {
	/** Map of cache keys to page cache entries */
	pages: Record<string, CacheEntry>;
	/** Map of cache keys to image cache entries */
	images: Record<string, CacheEntry>;
	/** ISO timestamp of when the cache was first created */
	created: string;
}

/** Represents a cached page retrieved from the cache */
export interface CachedPage {
	/** The HTML content of the cached page */
	content: string;
	/** ISO timestamp of when the page was cached */
	timestamp: string;
	/** Original URL of the cached page */
	url: string;
}
