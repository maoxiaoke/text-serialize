import type { Format } from "./index";

export const base64Format: Format = {
	id: "base64",
	label: "Base64",
	shortLabel: "B64",
	encode: (input: string): string => {
		if (input === "") return "";
		// Handle Unicode by encoding to UTF-8 first
		const bytes = new TextEncoder().encode(input);
		const binString = Array.from(bytes, (b) => String.fromCodePoint(b)).join("");
		return btoa(binString);
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			const binString = atob(input.trim());
			const bytes = Uint8Array.from(binString, (c) => c.codePointAt(0)!);
			return { output: new TextDecoder().decode(bytes), error: null };
		} catch {
			return {
				output: "",
				error: "Invalid Base64 string — input contains characters outside the Base64 alphabet",
			};
		}
	},
};
