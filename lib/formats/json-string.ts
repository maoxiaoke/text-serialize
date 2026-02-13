import type { Format } from "./index";

export const jsonStringFormat: Format = {
	id: "json-string",
	label: "JSON String",
	shortLabel: "JSON",
	encode: (input: string): string => {
		if (input === "") return "";
		return JSON.stringify(input);
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			const parsed = JSON.parse(input);
			if (typeof parsed !== "string") {
				return {
					output: "",
					error: "Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
				};
			}
			return { output: parsed, error: null };
		} catch {
			return {
				output: "",
				error: "Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
			};
		}
	},
};
