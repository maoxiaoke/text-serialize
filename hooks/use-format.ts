"use client";

import { useCallback, useState } from "react";
import { type FormatId, formats, getFormat } from "@/lib/formats";

export function useFormat() {
	const [formatId, setFormatId] = useState<FormatId>("json-string");

	const format = getFormat(formatId);

	const cycleFormat = useCallback(() => {
		setFormatId((prev) => {
			const idx = formats.findIndex((f) => f.id === prev);
			const next = (idx + 1) % formats.length;
			return formats[next].id;
		});
	}, []);

	return { formatId, setFormatId, format, cycleFormat };
}
