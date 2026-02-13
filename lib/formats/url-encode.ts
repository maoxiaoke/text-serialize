import type { Format } from "./index";

export const urlEncodeFormat: Format = {
	id: "url-encode",
	label: "URL Encode",
	shortLabel: "URL",
	encode: (input: string): string => {
		if (input === "") return "";
		return encodeURIComponent(input);
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			return { output: decodeURIComponent(input), error: null };
		} catch {
			return {
				output: "",
				error: "Invalid URL-encoded string — contains malformed percent-encoding sequences",
			};
		}
	},
};
