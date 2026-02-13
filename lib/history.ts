import type { FormatId } from "./formats";

export interface HistoryEntry {
	id: string;
	input: string;
	output: string;
	format: FormatId;
	mode: "serialize" | "deserialize";
	timestamp: number;
}

const STORAGE_KEY = "text-serialize:history";
const MAX_ENTRIES = 50;
const MAX_ENTRY_SIZE = 10_000; // 10KB per field

function truncate(str: string, max: number): string {
	return str.length > max ? `${str.slice(0, max)}...` : str;
}

export function loadHistory(): HistoryEntry[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed;
	} catch {
		return [];
	}
}

export function saveHistory(entries: HistoryEntry[]): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
	} catch {
		// localStorage full or unavailable — silently fail
	}
}

export function addHistoryEntry(
	entries: HistoryEntry[],
	entry: Omit<HistoryEntry, "id" | "timestamp">,
): HistoryEntry[] {
	const newEntry: HistoryEntry = {
		...entry,
		input: truncate(entry.input, MAX_ENTRY_SIZE),
		output: truncate(entry.output, MAX_ENTRY_SIZE),
		id: crypto.randomUUID(),
		timestamp: Date.now(),
	};

	// Deduplicate: skip if same input+format+mode as last entry
	if (entries.length > 0) {
		const last = entries[0];
		if (
			last.input === newEntry.input &&
			last.format === newEntry.format &&
			last.mode === newEntry.mode
		) {
			return entries;
		}
	}

	const updated = [newEntry, ...entries].slice(0, MAX_ENTRIES);
	return updated;
}

export function clearHistory(): HistoryEntry[] {
	saveHistory([]);
	return [];
}

export function formatRelativeTime(timestamp: number): string {
	const diff = Date.now() - timestamp;
	const seconds = Math.floor(diff / 1000);
	if (seconds < 60) return "just now";
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	return `${days}d ago`;
}
