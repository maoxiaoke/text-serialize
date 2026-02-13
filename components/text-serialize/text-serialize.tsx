"use client";

import { ArrowDown } from "lucide-react";
import { useTheme } from "next-themes";
import {
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getFormat } from "@/lib/formats";
import { useFormat } from "@/hooks/use-format";
import { useHistory } from "@/hooks/use-history";
import { FormatSelector } from "./format-selector";
import { HistoryPanel, HistoryTrigger } from "./history-panel";
import { InputPanel } from "./input-panel";
import { ModeToggle } from "./mode-toggle";
import { OutputPanel } from "./output-panel";
import { ThemeToggle } from "./theme-toggle";

export function TextSerialize() {
	const [input, setInput] = useState("");
	const [mode, setMode] = useState<"serialize" | "deserialize">("serialize");
	const { formatId, setFormatId, format, cycleFormat } = useFormat();
	const history = useHistory();
	const { setTheme, resolvedTheme } = useTheme();
	const lastSavedRef = useRef("");

	const deferredInput = useDeferredValue(input);

	const result = useMemo(() => {
		if (mode === "serialize") {
			return { output: format.encode(deferredInput), error: null };
		}
		return format.decode(deferredInput);
	}, [mode, deferredInput, format]);

	// Save to history when output changes meaningfully
	useEffect(() => {
		if (
			result.output &&
			deferredInput &&
			!result.error &&
			deferredInput !== lastSavedRef.current
		) {
			const timer = setTimeout(() => {
				history.addEntry({
					input: deferredInput,
					output: result.output,
					format: formatId,
					mode,
				});
				lastSavedRef.current = deferredInput;
			}, 1000);
			return () => clearTimeout(timer);
		}
	}, [result.output, result.error, deferredInput, formatId, mode, history.addEntry]);

	const toggleMode = useCallback(() => {
		setMode((prev) => (prev === "serialize" ? "deserialize" : "serialize"));
	}, []);

	const clearInput = useCallback(() => {
		setInput("");
		lastSavedRef.current = "";
	}, []);

	const copyToClipboard = useCallback(async (): Promise<boolean> => {
		if (!result.output) return false;
		try {
			await navigator.clipboard.writeText(result.output);
			return true;
		} catch {
			return false;
		}
	}, [result.output]);

	const restoreFromHistory = useCallback(
		(entry: { input: string; format: string; mode: string }) => {
			setInput(entry.input);
			setFormatId(entry.format as typeof formatId);
			setMode(entry.mode as "serialize" | "deserialize");
			history.setIsOpen(false);
		},
		[setFormatId, history.setIsOpen],
	);

	useEffect(() => {
		function handleKeyDown(e: KeyboardEvent) {
			const mod = e.metaKey || e.ctrlKey;
			if (!mod || !e.shiftKey) return;

			switch (e.key.toUpperCase()) {
				case "C":
					e.preventDefault();
					copyToClipboard();
					break;
				case "X":
					e.preventDefault();
					toggleMode();
					break;
				case "K":
					e.preventDefault();
					clearInput();
					break;
				case "F":
					e.preventDefault();
					cycleFormat();
					break;
				case "H":
					e.preventDefault();
					history.toggle();
					break;
				case "T":
					e.preventDefault();
					setTheme(resolvedTheme === "dark" ? "light" : "dark");
					break;
			}
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [copyToClipboard, toggleMode, clearInput, cycleFormat, history.toggle, setTheme, resolvedTheme]);

	// Close panels on Escape
	useEffect(() => {
		function handleEscape(e: KeyboardEvent) {
			if (e.key === "Escape") {
				if (history.isOpen) {
					history.setIsOpen(false);
				}
			}
		}
		document.addEventListener("keydown", handleEscape);
		return () => document.removeEventListener("keydown", handleEscape);
	}, [history.isOpen, history.setIsOpen]);

	return (
		<TooltipProvider delayDuration={300}>
			<main className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-16">
				<div className="space-y-5">
					<ModeToggle
						mode={mode}
						onToggle={toggleMode}
						headerActions={
							<div className="flex items-center gap-0.5">
								<ThemeToggle />
								<HistoryTrigger
									count={history.entries.length}
									onClick={history.toggle}
								/>
							</div>
						}
					/>

					<FormatSelector value={formatId} onChange={setFormatId} />

					<InputPanel
						value={input}
						onChange={setInput}
						onClear={clearInput}
						mode={mode}
					/>

					<div className="flex justify-center text-muted-foreground/30">
						<ArrowDown className="size-5 animate-bounce-subtle" />
					</div>

					<OutputPanel
						value={result.output}
						error={result.error}
						mode={mode}
						onCopy={copyToClipboard}
					/>

					<p className="text-center text-[11px] text-muted-foreground/40">
						Runs entirely in your browser. No data is sent to any server.
					</p>
				</div>
			</main>

			<HistoryPanel
				entries={history.entries}
				isOpen={history.isOpen}
				onClose={() => history.setIsOpen(false)}
				onClear={history.clear}
				onRestore={restoreFromHistory}
			/>
		</TooltipProvider>
	);
}
