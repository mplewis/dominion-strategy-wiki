import { initCommon } from "./core/initialization";

/**
 * Entry point for the wiki userscript. Runs initialization immediately, and if the
 * DOM is not ready for it, retries once the DOM has finished loading.
 * @returns {Promise<void>} Resolves when initialization completes or is queued
 */
async function init(): Promise<void> {
	try {
		await initCommon();
	} catch {
		document.addEventListener("DOMContentLoaded", async () => {
			await initCommon();
		});
	}
}

init();
