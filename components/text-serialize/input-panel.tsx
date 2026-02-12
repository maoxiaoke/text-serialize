"use client";

import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface InputPanelProps {
	value: string;
	onChange: (value: string) => void;
	onClear: () => void;
	mode: "serialize" | "deserialize";
}

export function InputPanel({
	value,
	onChange,
	onClear,
	mode,
}: InputPanelProps) {
	const label = mode === "serialize" ? "Raw Text" : "Serialized String";
	const placeholder =
		mode === "serialize"
			? "Paste your text here..."
			: 'Paste a JSON string (e.g. "Hello\\nWorld")...';
	const charCount = value.length;
	const isLarge = charCount > 1_000_000;

	return (
		<div className="space-y-3 rounded-xl border border-border bg-card/80 p-4 transition-colors">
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
								onClick={onClear}
							>
								<X className="size-3.5" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>
							<p>
								Clear input{" "}
								<kbd className="ml-1 rounded bg-primary-foreground/20 px-1 py-0.5 text-[10px]">
									Ctrl+Shift+K
								</kbd>
							</p>
						</TooltipContent>
					</Tooltip>
				)}
			</div>
			<Textarea
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				className="min-h-[180px] resize-y border-border/50 bg-background/50 font-[family-name:var(--font-geist-mono)] text-sm leading-relaxed transition-shadow focus-visible:ring-primary/40"
				spellCheck={false}
				autoComplete="off"
				data-testid="input-textarea"
			/>
			<div className="flex items-center gap-2">
				<span className="text-[11px] text-muted-foreground/60">
					{charCount.toLocaleString()} characters
				</span>
				{isLarge && (
					<Badge
						variant="outline"
						className="text-[10px] text-amber-500 border-amber-500/30"
					>
						Large input — conversion may be slow
					</Badge>
				)}
			</div>
		</div>
	);
}
