/**
 * Replaces every {{TOKEN}} placeholder in a template with its value, leaving
 * unmatched tokens in place. Trims the template first so the formatting
 * newline every template file ends with never leaks into rendered fragments.
 */
export function renderTemplate(template: string, values: Record<string, string>): string {
	return template.trim().replace(/\{\{(\w+)\}\}/g, (placeholder, key: string) => values[key] ?? placeholder);
}
