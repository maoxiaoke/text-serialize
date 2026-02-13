"use client";

import type { ReactNode } from "react";
import { Kbd } from "@/components/ui/kbd";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ModeToggleProps {
	mode: "serialize" | "deserialize";
	onToggle: () => void;
	headerActions?: ReactNode;
}

export function ModeToggle({ mode, onToggle, headerActions }: ModeToggleProps) {
	return (
		<div className="space-y-4">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-1">
					<div className="flex items-center gap-2">
						<h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
							Text Serialize
						</h1>
						{headerActions}
					</div>
					<p className="text-[13px] leading-normal text-muted-foreground">
						Paste any text, get a safe serialized string.
					</p>
				</div>
				<Tooltip>
					<TooltipTrigger asChild>
						<div className="inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/50 p-1">
							<button
								type="button"
								aria-pressed={mode === "serialize"}
								onClick={mode === "deserialize" ? onToggle : undefined}
								className={cn(
									"rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200",
									mode === "serialize"
										? "bg-background text-foreground shadow-sm"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								Serialize
							</button>
							<button
								type="button"
								aria-pressed={mode === "deserialize"}
								onClick={mode === "serialize" ? onToggle : undefined}
								className={cn(
									"rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200",
									mode === "deserialize"
										? "bg-background text-foreground shadow-sm"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								Deserialize
							</button>
						</div>
					</TooltipTrigger>
					<TooltipContent>
						<p className="flex items-center gap-1.5">
							Swap mode <Kbd>Ctrl+Shift+X</Kbd>
						</p>
					</TooltipContent>
				</Tooltip>
			</div>
		</div>
	);
}
