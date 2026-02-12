"use client";

import { ArrowDown } from "lucide-react";
import {
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useState,
} from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { deserialize, serialize } from "@/lib/serialize";
import { InputPanel } from "./input-panel";
import { ModeToggle } from "./mode-toggle";
import { OutputPanel } from "./output-panel";

export function TextSerialize() {
	const [input, setInput] = useState("");
	const [mode, setMode] = useState<"serialize" | "deserialize">("serialize");

	const deferredInput = useDeferredValue(input);

	const result = useMemo(() => {
		if (mode === "serialize") {
			return { output: serialize(deferredInput), error: null };
		}
		return deserialize(deferredInput);
	}, [mode, deferredInput]);

	const toggleMode = useCallback(() => {
		setMode((prev) => (prev === "serialize" ? "deserialize" : "serialize"));
	}, []);

	const clearInput = useCallback(() => {
		setInput("");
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
			}
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [copyToClipboard, toggleMode, clearInput]);

	return (
		<TooltipProvider delayDuration={300}>
			<main className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-16">
				<div className="space-y-5">
					<ModeToggle mode={mode} onToggle={toggleMode} />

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
		</TooltipProvider>
	);
}
