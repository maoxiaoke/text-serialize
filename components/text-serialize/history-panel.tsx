"use client";

import { Clock, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { FormatId } from "@/lib/formats";
import { type HistoryEntry, formatRelativeTime } from "@/lib/history";

interface HistoryPanelProps {
	entries: HistoryEntry[];
	isOpen: boolean;
	onClose: () => void;
	onClear: () => void;
	onRestore: (entry: HistoryEntry) => void;
}

export function HistoryTrigger({
	count,
	onClick,
}: { count: number; onClick: () => void }) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="size-8 text-muted-foreground hover:text-foreground"
					onClick={onClick}
					data-testid="history-toggle"
				>
					<Clock className="size-4" />
					{count > 0 && (
						<span className="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground">
							{count > 9 ? "9+" : count}
						</span>
					)}
				</Button>
			</TooltipTrigger>
			<TooltipContent>
				<p className="flex items-center gap-1.5">
					History <Kbd>Ctrl+Shift+H</Kbd>
				</p>
			</TooltipContent>
		</Tooltip>
	);
}

const FORMAT_COLORS: Record<FormatId, string> = {
	"json-string": "border-blue-500/30 text-blue-400",
	"url-encode": "border-emerald-500/30 text-emerald-400",
	base64: "border-purple-500/30 text-purple-400",
	"html-entities": "border-orange-500/30 text-orange-400",
	"unicode-escape": "border-pink-500/30 text-pink-400",
	"hex-dump": "border-cyan-500/30 text-cyan-400",
};

export function HistoryPanel({
	entries,
	isOpen,
	onClose,
	onClear,
	onRestore,
}: HistoryPanelProps) {
	if (!isOpen) return null;

	return (
		<>
			{/* Backdrop */}
			<div
				className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px]"
				onClick={onClose}
				onKeyDown={(e) => e.key === "Escape" && onClose()}
			/>

			{/* Panel */}
			<div className="fixed top-0 right-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-border bg-background shadow-2xl animate-fade-in">
				{/* Header */}
				<div className="flex items-center justify-between border-b border-border px-4 py-3">
					<div className="flex items-center gap-2">
						<Clock className="size-4 text-muted-foreground" />
						<h2 className="text-sm font-semibold">History</h2>
						<span className="text-xs text-muted-foreground">
							({entries.length})
						</span>
					</div>
					<div className="flex items-center gap-1">
						{entries.length > 0 && (
							<Tooltip>
								<TooltipTrigger asChild>
									<Button
										variant="ghost"
										size="icon"
										className="size-7 text-muted-foreground hover:text-destructive"
										onClick={onClear}
									>
										<Trash2 className="size-3.5" />
									</Button>
								</TooltipTrigger>
								<TooltipContent>Clear all history</TooltipContent>
							</Tooltip>
						)}
						<Button
							variant="ghost"
							size="icon"
							className="size-7 text-muted-foreground hover:text-foreground"
							onClick={onClose}
						>
							<X className="size-3.5" />
						</Button>
					</div>
				</div>

				{/* Entries */}
				<div className="flex-1 overflow-y-auto p-2">
					{entries.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-12 text-center">
							<Clock className="mb-3 size-8 text-muted-foreground/30" />
							<p className="text-sm text-muted-foreground">
								No history yet
							</p>
							<p className="mt-1 text-xs text-muted-foreground/60">
								Your conversions will appear here
							</p>
						</div>
					) : (
						<div className="space-y-1">
							{entries.map((entry) => (
								<button
									key={entry.id}
									type="button"
									onClick={() => onRestore(entry)}
									className="group w-full rounded-lg p-3 text-left transition-colors hover:bg-muted/50"
								>
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-1.5">
											<Badge
												variant="outline"
												className={`text-[9px] px-1.5 py-0 ${FORMAT_COLORS[entry.format] || ""}`}
											>
												{entry.format === "json-string"
													? "JSON"
													: entry.format.toUpperCase()}
											</Badge>
											<span className="text-[10px] text-muted-foreground/60">
												{entry.mode === "serialize" ? "enc" : "dec"}
											</span>
										</div>
										<span className="text-[10px] text-muted-foreground/50">
											{formatRelativeTime(entry.timestamp)}
										</span>
									</div>
									<p className="mt-1.5 truncate font-[family-name:var(--font-geist-mono)] text-[11px] text-muted-foreground group-hover:text-foreground">
										{entry.input.slice(0, 80)}
									</p>
								</button>
							))}
						</div>
					)}
				</div>

				{/* Footer */}
				<div className="border-t border-border px-4 py-2.5">
					<p className="text-[10px] text-muted-foreground/50">
						History is stored locally. No data leaves your browser.
					</p>
				</div>
			</div>
		</>
	);
}
