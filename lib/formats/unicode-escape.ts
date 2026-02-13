import type { Format } from "./index";

export const unicodeEscapeFormat: Format = {
	id: "unicode-escape",
	label: "Unicode Escape",
	shortLabel: "\\u",
	encode: (input: string): string => {
		if (input === "") return "";
		return Array.from(input)
			.map((char) => {
				const code = char.codePointAt(0)!;
				if (code > 0xffff) {
					return `\\u{${code.toString(16).toUpperCase()}}`;
				}
				if (code > 0x7e || code < 0x20) {
					return `\\u${code.toString(16).toUpperCase().padStart(4, "0")}`;
				}
				return char;
			})
			.join("");
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			const decoded = input
				.replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) =>
					String.fromCodePoint(Number.parseInt(hex, 16)),
				)
				.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
					String.fromCodePoint(Number.parseInt(hex, 16)),
				);
			return { output: decoded, error: null };
		} catch {
			return {
				output: "",
				error: "Invalid Unicode escape string — contains malformed \\uXXXX sequences",
			};
		}
	},
};
