import type { Format } from "./index";

const ENTITY_MAP: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

const REVERSE_ENTITY_MAP: Record<string, string> = {
	"&amp;": "&",
	"&lt;": "<",
	"&gt;": ">",
	"&quot;": '"',
	"&#39;": "'",
	"&#x27;": "'",
	"&apos;": "'",
};

export const htmlEntitiesFormat: Format = {
	id: "html-entities",
	label: "HTML Entities",
	shortLabel: "HTML",
	encode: (input: string): string => {
		if (input === "") return "";
		return input.replace(/[&<>"']/g, (char) => ENTITY_MAP[char] || char);
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			// Handle named entities and numeric entities
			const decoded = input
				.replace(
					/&(?:amp|lt|gt|quot|apos|#39|#x27);/g,
					(entity) => REVERSE_ENTITY_MAP[entity] || entity,
				)
				.replace(/&#(\d+);/g, (_, code) =>
					String.fromCodePoint(Number.parseInt(code, 10)),
				)
				.replace(/&#x([0-9a-fA-F]+);/g, (_, code) =>
					String.fromCodePoint(Number.parseInt(code, 16)),
				);
			return { output: decoded, error: null };
		} catch {
			return {
				output: "",
				error: "Invalid HTML entity string — contains malformed entity references",
			};
		}
	},
};
