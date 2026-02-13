"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Textarea } from "@/components/ui/textarea";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface OutputPanelProps {
	value: string;
	error: string | null;
	mode: "serialize" | "deserialize";
	onCopy: () => Promise<boolean>;
}

export function OutputPanel({ value, error, mode, onCopy }: OutputPanelProps) {
	const [copied, setCopied] = useState(false);
	const [flashCopy, setFlashCopy] = useState(false);
	const label = mode === "serialize" ? "Serialized String" : "Raw Text";
	const charCount = value.length;

	const handleCopy = useCallback(async () => {
		const success = await onCopy();
		if (success) {
			setCopied(true);
			setFlashCopy(true);
			setTimeout(() => setCopied(false), 2000);
			setTimeout(() => setFlashCopy(false), 300);
		}
	}, [onCopy]);

	return (
		<div
			className={`space-y-3 rounded-xl border p-4 transition-all duration-200 ${
				flashCopy
					? "border-emerald-500/50 shadow-[0_0_12px_-3px_rgba(52,211,153,0.3)]"
					: "border-border bg-card/50"
			}`}
		>
			<div className="flex items-center justify-between">
				<span className="text-xs font-medium uppercase tracking-wider text-muted-foreground/70">
					{label}
				</span>
				{value.length > 0 && (
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								variant="ghost"
								size="icon"
								className="size-7 text-muted-foreground hover:text-foreground"
								onClick={handleCopy}
							>
								{copied ? (
									<Check className="size-3.5 animate-check-pop text-emerald-400" />
								) : (
									<Copy className="size-3.5" />
								)}
							</Button>
						</TooltipTrigger>
						<TooltipContent>
							<p className="flex items-center gap-1.5">
								{copied ? "Copied!" : "Copy output"}
								{!copied && <Kbd>Ctrl+Shift+C</Kbd>}
							</p>
						</TooltipContent>
					</Tooltip>
				)}
			</div>
			<Textarea
				value={error ? "" : value}
				readOnly
				className="min-h-[180px] resize-y border-border/50 bg-muted/20 font-[family-name:var(--font-geist-mono)] text-sm leading-relaxed"
				placeholder="Output will appear here..."
				data-testid="output-textarea"
			/>
			{error ? (
				<p className="text-xs text-destructive" data-testid="error-message">
					{error}
				</p>
			) : (
				<span className="text-[11px] text-muted-foreground/60">
					{charCount.toLocaleString()} characters
				</span>
			)}
		</div>
	);
}
