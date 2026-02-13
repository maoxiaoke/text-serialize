"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { Kbd } from "@/components/ui/kbd";

export function ThemeToggle() {
	const { theme, setTheme, resolvedTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => setMounted(true), []);

	if (!mounted) {
		return <div className="size-8" />;
	}

	const isDark = resolvedTheme === "dark";

	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="size-8 text-muted-foreground hover:text-foreground"
					onClick={() => setTheme(isDark ? "light" : "dark")}
					data-testid="theme-toggle"
				>
					{isDark ? (
						<Sun className="size-4 transition-transform duration-300 hover:rotate-45" />
					) : (
						<Moon className="size-4 transition-transform duration-300 hover:-rotate-12" />
					)}
				</Button>
			</TooltipTrigger>
			<TooltipContent>
				<p className="flex items-center gap-1.5">
					Switch to {isDark ? "light" : "dark"} mode
					<Kbd>Ctrl+Shift+T</Kbd>
				</p>
			</TooltipContent>
		</Tooltip>
	);
}
