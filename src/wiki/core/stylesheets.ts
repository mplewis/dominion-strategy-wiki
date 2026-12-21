/**
 * Browser-specific stylesheet initialization for the Dominion Strategy Wiki.
 * This module handles CSS injection safely in both browser and Node.js environments.
 */
import navboxImagesCss from "../templates/navbox-images.css";

/** Adopted stylesheet hiding card hover images in navboxes; null where CSSStyleSheet is unavailable */
export const dominionStrategyStyleSheet = typeof CSSStyleSheet !== "undefined" ? new CSSStyleSheet() : null;

if (dominionStrategyStyleSheet) {
	dominionStrategyStyleSheet.replaceSync(navboxImagesCss);
}
