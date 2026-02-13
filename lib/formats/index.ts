import { base64Format } from "./base64";
import { hexDumpFormat } from "./hex-dump";
import { htmlEntitiesFormat } from "./html-entities";
import { jsonStringFormat } from "./json-string";
import { unicodeEscapeFormat } from "./unicode-escape";
import { urlEncodeFormat } from "./url-encode";

export type FormatId =
	| "json-string"
	| "url-encode"
	| "base64"
	| "html-entities"
	| "unicode-escape"
	| "hex-dump";

export interface Format {
	id: FormatId;
	label: string;
	shortLabel: string;
	encode: (input: string) => string;
	decode: (input: string) => { output: string; error: string | null };
}

export const formats: Format[] = [
	jsonStringFormat,
	urlEncodeFormat,
	base64Format,
	htmlEntitiesFormat,
	unicodeEscapeFormat,
	hexDumpFormat,
];

export const formatMap = new Map<FormatId, Format>(
	formats.map((f) => [f.id, f]),
);

export function getFormat(id: FormatId): Format {
	return formatMap.get(id) ?? jsonStringFormat;
}
