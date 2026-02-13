"use client";

import { X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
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

	const [isDragOver, setIsDragOver] = useState(false);
	const dropRef = useRef<HTMLDivElement>(null);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			setIsDragOver(false);
			const file = e.dataTransfer.files[0];
			if (!file) return;

			// Only accept text-like files under 5MB
			const maxSize = 5 * 1024 * 1024;
			if (file.size > maxSize) return;

			const reader = new FileReader();
			reader.onload = () => {
				if (typeof reader.result === "string") {
					onChange(reader.result);
				}
			};
			reader.readAsText(file);
		},
		[onChange],
	);

	const handleDragOver = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		setIsDragOver(true);
	}, []);

	const handleDragLeave = useCallback(() => {
		setIsDragOver(false);
	}, []);

	return (
		<div
			ref={dropRef}
			className={`space-y-3 rounded-xl border p-4 transition-all duration-200 ${
				isDragOver
					? "border-primary bg-primary/5 shadow-[0_0_0_1px_var(--primary)]"
					: "border-border bg-card/80"
			}`}
			onDrop={handleDrop}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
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
								onClick={onClear}
							>
								<X className="size-3.5" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>
							<p className="flex items-center gap-1.5">
								Clear input <Kbd>Ctrl+Shift+K</Kbd>
							</p>
						</TooltipContent>
					</Tooltip>
				)}
			</div>
			<Textarea
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={isDragOver ? "Drop file here..." : placeholder}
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
