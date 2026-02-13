"use client";

import { ChevronDown } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { type FormatId, formats } from "@/lib/formats";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/kbd";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface FormatSelectorProps {
	value: FormatId;
	onChange: (id: FormatId) => void;
}

export function FormatSelector({ value, onChange }: FormatSelectorProps) {
	const [isOpen, setIsOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	const current = formats.find((f) => f.id === value)!;

	useEffect(() => {
		function handleClickOutside(e: MouseEvent) {
			if (ref.current && !ref.current.contains(e.target as Node)) {
				setIsOpen(false);
			}
		}
		if (isOpen) {
			document.addEventListener("mousedown", handleClickOutside);
			return () => document.removeEventListener("mousedown", handleClickOutside);
		}
	}, [isOpen]);

	return (
		<div ref={ref} className="relative">
			<Tooltip>
				<TooltipTrigger asChild>
					<button
						type="button"
						onClick={() => setIsOpen((p) => !p)}
						className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
						data-testid="format-selector"
					>
						<span className="text-muted-foreground">Format:</span>
						{current.shortLabel}
						<ChevronDown
							className={cn(
								"size-3 text-muted-foreground transition-transform duration-200",
								isOpen && "rotate-180",
							)}
						/>
					</button>
				</TooltipTrigger>
				<TooltipContent>
					<p className="flex items-center gap-1.5">
						Cycle format <Kbd>Ctrl+Shift+F</Kbd>
					</p>
				</TooltipContent>
			</Tooltip>

			{isOpen && (
				<div className="absolute top-full left-0 z-50 mt-1 min-w-[180px] overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg animate-fade-in-scale">
					{formats.map((f) => (
						<button
							key={f.id}
							type="button"
							onClick={() => {
								onChange(f.id);
								setIsOpen(false);
							}}
							className={cn(
								"flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors",
								f.id === value
									? "bg-primary/10 text-primary font-medium"
									: "text-foreground hover:bg-muted",
							)}
						>
							<span className="w-8 shrink-0 text-[10px] font-semibold uppercase text-muted-foreground">
								{f.shortLabel}
							</span>
							{f.label}
						</button>
					))}
				</div>
			)}
		</div>
	);
}
