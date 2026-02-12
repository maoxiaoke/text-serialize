export function serialize(input: string): string {
	if (input === "") return "";
	return JSON.stringify(input);
}

export interface DeserializeResult {
	output: string;
	error: string | null;
}

export function deserialize(input: string): DeserializeResult {
	if (input === "") return { output: "", error: null };
	try {
		const parsed = JSON.parse(input);
		if (typeof parsed !== "string") {
			return {
				output: "",
				error:
					"Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
			};
		}
		return { output: parsed, error: null };
	} catch {
		return {
			output: "",
			error:
				"Invalid serialized string — input must be a valid JSON string (wrapped in double quotes with proper escaping)",
		};
	}
}
