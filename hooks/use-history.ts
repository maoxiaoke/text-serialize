"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormatId } from "@/lib/formats";
import {
	type HistoryEntry,
	addHistoryEntry,
	clearHistory,
	loadHistory,
	saveHistory,
} from "@/lib/history";

export function useHistory() {
	const [entries, setEntries] = useState<HistoryEntry[]>([]);
	const [isOpen, setIsOpen] = useState(false);

	useEffect(() => {
		setEntries(loadHistory());
	}, []);

	const addEntry = useCallback(
		(entry: {
			input: string;
			output: string;
			format: FormatId;
			mode: "serialize" | "deserialize";
		}) => {
			if (!entry.input || !entry.output) return;
			setEntries((prev) => {
				const updated = addHistoryEntry(prev, entry);
				saveHistory(updated);
				return updated;
			});
		},
		[],
	);

	const clear = useCallback(() => {
		setEntries(clearHistory());
	}, []);

	const toggle = useCallback(() => {
		setIsOpen((prev) => !prev);
	}, []);

	return { entries, addEntry, clear, isOpen, setIsOpen, toggle };
}
