import type * as React from "react";
import { cn } from "@/lib/utils";

function Kbd({
	className,
	...props
}: React.ComponentProps<"kbd">) {
	return (
		<kbd
			className={cn(
				"pointer-events-none inline-flex h-5 items-center gap-1 rounded border border-border bg-muted px-1.5 font-[family-name:var(--font-geist-mono)] text-[10px] font-medium text-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export { Kbd };
