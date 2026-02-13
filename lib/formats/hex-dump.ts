import type { Format } from "./index";

export const hexDumpFormat: Format = {
	id: "hex-dump",
	label: "Hex Dump",
	shortLabel: "HEX",
	encode: (input: string): string => {
		if (input === "") return "";
		const bytes = new TextEncoder().encode(input);
		return Array.from(bytes)
			.map((b) => b.toString(16).padStart(2, "0"))
			.join(" ");
	},
	decode: (input: string) => {
		if (input === "") return { output: "", error: null };
		try {
			const cleaned = input.replace(/\s+/g, "");
			if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
				return {
					output: "",
					error: "Invalid hex string — input must contain only hexadecimal characters (0-9, a-f, A-F)",
				};
			}
			if (cleaned.length % 2 !== 0) {
				return {
					output: "",
					error: "Invalid hex string — input must have an even number of hex characters",
				};
			}
			const bytes = new Uint8Array(cleaned.length / 2);
			for (let i = 0; i < cleaned.length; i += 2) {
				bytes[i / 2] = Number.parseInt(cleaned.substring(i, i + 2), 16);
			}
			return { output: new TextDecoder().decode(bytes), error: null };
		} catch {
			return {
				output: "",
				error: "Invalid hex string — could not decode bytes to UTF-8 text",
			};
		}
	},
};
