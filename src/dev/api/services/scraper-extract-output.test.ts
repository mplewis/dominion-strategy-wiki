import { describe, expect, it } from "vitest";
import { extractCardsGallerySection } from "./scraper-extract.js";

describe("extractCardsGallerySection output document", () => {
	it("wraps extracted content in proper HTML structure", async () => {
		const mockHtml = `
			<html>
				<body>
					<h2>Cards gallery</h2>
					<p>Content</p>
					<h2>Next</h2>
				</body>
			</html>
		`.trim();

		const result = await extractCardsGallerySection(mockHtml);

		expect(result).toContain("<!DOCTYPE html>");
		expect(result).toContain("<html>");
		expect(result).toContain("<head>");
		expect(result).toContain("<title>Cards Gallery</title>");
		expect(result).toContain("<body>");
		expect(result).toContain("</body>");
		expect(result).toContain("</html>");
	});

	it("includes basic HTML structure without inline styles", async () => {
		const mockHtml = `
			<html>
				<body>
					<h2>Cards gallery</h2>
					<p>Content</p>
				</body>
			</html>
		`.trim();

		const result = await extractCardsGallerySection(mockHtml);

		expect(result).toContain("<!DOCTYPE html>");
		expect(result).toContain("<title>Cards Gallery</title>");
		expect(result).not.toContain("<style>");
	});

	it("preserves card image HTML structure", async () => {
		const mockHtml = `
			<html>
				<body>
					<h2>Cards gallery</h2>
					<h3>Kingdom cards</h3>
					<p>
						<span class="cardcost cost$06">
							<span typeof="mw:File">
								<a href="/index.php/Altar" title="Altar">
									<img alt="" src="/images/thumb/b/b3/Altar.jpg/200px-Altar.jpg" width="200" height="320" />
								</a>
							</span>
						</span>
						<span class="cardcost cost$04">
							<span typeof="mw:File">
								<a href="/index.php/Armory" title="Armory">
									<img alt="" src="/images/thumb/a/a7/Armory.jpg/200px-Armory.jpg" width="200" height="320" />
								</a>
							</span>
						</span>
					</p>
					<h2>Next section</h2>
				</body>
			</html>
		`.trim();

		const result = await extractCardsGallerySection(mockHtml);

		expect(result).toContain("cardcost cost$06");
		expect(result).toContain("cardcost cost$04");
		expect(result).toContain('href="https://wiki.dominionstrategy.com/index.php/Altar"');
		expect(result).toContain('href="https://wiki.dominionstrategy.com/index.php/Armory"');
		expect(result).toContain('src="/images/thumb/b/b3/Altar.jpg/200px-Altar.jpg"');
		expect(result).toContain('src="/images/thumb/a/a7/Armory.jpg/200px-Armory.jpg"');
		expect(result).toContain("Altar.jpg");
		expect(result).toContain("Armory.jpg");
		expect(result).not.toContain("Next section");
	});
});
