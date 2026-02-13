import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
	await page.goto("/text-serialize");
});

// ─── F002: Serialize Functionality ──────────────────────────────────────────

test.describe("F002: Serialize functionality", () => {
	test("should serialize plain text", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello World");
		await expect(output).toHaveValue('"Hello World"');
	});

	test("should serialize text with newlines", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("line1\nline2\nline3");
		await expect(output).toHaveValue('"line1\\nline2\\nline3"');
	});

	test("should serialize text with double quotes", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('She said "hello"');
		await expect(output).toHaveValue('"She said \\"hello\\""');
	});

	test("should serialize text with backslashes", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("path\\to\\file");
		await expect(output).toHaveValue('"path\\\\to\\\\file"');
	});

	test("should serialize text with tabs", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("col1\tcol2\tcol3");
		await expect(output).toHaveValue('"col1\\tcol2\\tcol3"');
	});

	test("should handle empty input", async ({ page }) => {
		const output = page.getByTestId("output-textarea");
		await expect(output).toHaveValue("");
	});

	test("should show character count", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		await input.fill("Hello");
		await expect(page.getByText("5 characters").first()).toBeVisible();
	});
});

// ─── F003: Mode Toggle (Serialize ↔ Deserialize) ───────────────────────────

test.describe("F003: Mode toggle", () => {
	test("should default to serialize mode", async ({ page }) => {
		const serializeBtn = page.getByRole("button", {
			name: "Serialize",
			exact: true,
		});
		await expect(serializeBtn).toHaveAttribute("aria-pressed", "true");
	});

	test("should toggle to deserialize mode", async ({ page }) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const deserializeBtn = page.getByRole("button", { name: "Deserialize" });
		await expect(deserializeBtn).toHaveAttribute("aria-pressed", "true");
	});

	test("should toggle back to serialize mode", async ({ page }) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		await page
			.getByRole("button", { name: "Serialize", exact: true })
			.click();
		const serializeBtn = page.getByRole("button", {
			name: "Serialize",
			exact: true,
		});
		await expect(serializeBtn).toHaveAttribute("aria-pressed", "true");
	});

	test("should deserialize a valid JSON string", async ({ page }) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('"Hello\\nWorld"');
		await expect(output).toHaveValue("Hello\nWorld");
	});

	test("should show error for invalid JSON in deserialize mode", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill("not valid json");
		await expect(page.getByTestId("error-message")).toBeVisible();
		await expect(page.getByTestId("error-message")).toContainText(
			"Invalid serialized string",
		);
	});

	test("should show error for non-string JSON in deserialize mode", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill("42");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should update input label based on mode", async ({ page }) => {
		await expect(page.getByText("Raw Text")).toBeVisible();
		await page.getByRole("button", { name: "Deserialize" }).click();
		await expect(page.getByText("Serialized String").first()).toBeVisible();
	});

	test("should update output label based on mode", async ({ page }) => {
		// In serialize mode: input = "Raw Text", output = "Serialized String"
		// Use the output card's label (find by output textarea ancestor)
		const outputCard = page.getByTestId("output-textarea").locator("xpath=ancestor::div[contains(@class,'rounded-xl')]");
		await expect(outputCard.getByText("Serialized String")).toBeVisible();

		await page.getByRole("button", { name: "Deserialize" }).click();
		// In deserialize mode: output label becomes "Raw Text"
		await expect(outputCard.getByText("Raw Text")).toBeVisible();
	});
});

// ─── F004: Clipboard & Keyboard Shortcuts ───────────────────────────────────

test.describe("F004: Clipboard and keyboard shortcuts", () => {
	test("should show copy button when output has content", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");
		await input.fill("test");

		// Wait for deferred output to be computed
		await expect(output).not.toHaveValue("");

		// The output section has a button that shows when content exists
		const outputCard = output.locator("xpath=ancestor::div[contains(@class,'rounded-xl')]");
		await expect(outputCard.getByRole("button")).toBeVisible();
	});

	test("should not show copy button when output is empty", async ({
		page,
	}) => {
		// The output textarea should be empty
		await expect(page.getByTestId("output-textarea")).toHaveValue("");
		// The output card should have no buttons (copy appears only when content exists)
		const outputCard = page.getByTestId("output-textarea").locator("xpath=ancestor::div[contains(@class,'rounded-xl')]");
		await expect(outputCard.getByRole("button")).toHaveCount(0);
	});

	test("should show clear button when input has content", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		await input.fill("something");
		// The clear (X) button should appear in the input panel
		const inputSection = page.getByText("Raw Text").locator("..");
		await expect(inputSection.getByRole("button")).toBeVisible();
	});

	test("should clear input via clear button", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		await input.fill("something to clear");

		// Click the clear button (X icon) in input panel header
		const inputSection = page.getByText("Raw Text").locator("..");
		await inputSection.getByRole("button").click();

		await expect(input).toHaveValue("");
	});

	test("should toggle mode via Ctrl+Shift+X", async ({ page }) => {
		const serializeBtn = page.getByRole("button", {
			name: "Serialize",
			exact: true,
		});
		await expect(serializeBtn).toHaveAttribute("aria-pressed", "true");

		await page.keyboard.press("Control+Shift+X");

		const deserializeBtn = page.getByRole("button", { name: "Deserialize" });
		await expect(deserializeBtn).toHaveAttribute("aria-pressed", "true");
	});

	test("should clear input via Ctrl+Shift+K", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		await input.fill("text to clear");
		await expect(input).toHaveValue("text to clear");

		await page.keyboard.press("Control+Shift+K");
		await expect(input).toHaveValue("");
	});
});

// ─── F005: Large Text Handling ──────────────────────────────────────────────

test.describe("F005: Large text handling", () => {
	test("should show large input warning badge when input > 1M chars", async ({
		page,
	}) => {
		const input = page.getByTestId("input-textarea");
		const largeText = "a".repeat(1_000_001);
		await input.fill(largeText);

		await expect(page.getByText("Large input")).toBeVisible();
	});

	test("should not show large input warning for small text", async ({
		page,
	}) => {
		const input = page.getByTestId("input-textarea");
		await input.fill("small text");

		await expect(page.getByText("Large input")).not.toBeVisible();
	});

	test("should correctly serialize medium-length text", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");
		const mediumText = "x".repeat(10_000);
		await input.fill(mediumText);

		const expectedOutput = JSON.stringify(mediumText);
		await expect(output).toHaveValue(expectedOutput);
	});
});

// ─── Edge Cases ─────────────────────────────────────────────────────────────

test.describe("Edge cases", () => {
	test("should handle Unicode characters", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello 你好 こんにちは 🌍");
		const expected = JSON.stringify("Hello 你好 こんにちは 🌍");
		await expect(output).toHaveValue(expected);
	});

	test("should handle emoji", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("🎉🚀💻");
		await expect(output).toHaveValue(JSON.stringify("🎉🚀💻"));
	});

	test("should handle special JSON characters", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('{"key": "value"}');
		await expect(output).toHaveValue(JSON.stringify('{"key": "value"}'));
	});

	test("should handle only whitespace", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("   ");
		await expect(output).toHaveValue('"   "');
	});

	test("should handle single character", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("a");
		await expect(output).toHaveValue('"a"');
	});

	test("should handle mixed escape sequences", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('Hello\n"World"\ttab\\slash');
		const expected = JSON.stringify('Hello\n"World"\ttab\\slash');
		await expect(output).toHaveValue(expected);
	});

	test("should roundtrip serialize then deserialize", async ({ page }) => {
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");
		const original = 'Line 1\nLine 2\t"quoted"\nEnd\\';

		// Step 1: Serialize
		await input.fill(original);
		const serialized = await output.inputValue();
		expect(serialized).toBeTruthy();

		// Step 2: Switch to deserialize
		await page.getByRole("button", { name: "Deserialize" }).click();

		// Step 3: Paste the serialized output
		await input.fill(serialized);

		// Step 4: Output should match original
		await expect(output).toHaveValue(original);
	});

	test("should handle deserialize with empty JSON string", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('""');
		await expect(output).toHaveValue("");
		await expect(page.getByTestId("error-message")).not.toBeVisible();
	});

	test("should handle deserialize with JSON array (non-string)", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill("[1,2,3]");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should handle deserialize with JSON object (non-string)", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill('{"a":1}');
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should handle deserialize with boolean (non-string)", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill("true");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should handle deserialize with null (non-string)", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		const input = page.getByTestId("input-textarea");

		await input.fill("null");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});
});

// ─── Theme Toggle ────────────────────────────────────────────────────────────

test.describe("Theme toggle", () => {
	test("should have a theme toggle button", async ({ page }) => {
		await expect(page.getByTestId("theme-toggle")).toBeVisible();
	});

	test("should toggle from dark to light mode", async ({ page }) => {
		const html = page.locator("html");
		await expect(html).toHaveClass(/dark/);

		await page.getByTestId("theme-toggle").click();
		await expect(html).not.toHaveClass(/dark/);
	});

	test("should toggle back to dark mode", async ({ page }) => {
		await page.getByTestId("theme-toggle").click();
		await expect(page.locator("html")).not.toHaveClass(/dark/);

		await page.getByTestId("theme-toggle").click();
		await expect(page.locator("html")).toHaveClass(/dark/);
	});

	test("should not break serialization in light mode", async ({ page }) => {
		await page.getByTestId("theme-toggle").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello World");
		await expect(output).toHaveValue('"Hello World"');
	});

	test("should toggle theme via Ctrl+Shift+T", async ({ page }) => {
		const html = page.locator("html");
		await expect(html).toHaveClass(/dark/);

		await page.keyboard.press("Control+Shift+T");
		await expect(html).not.toHaveClass(/dark/);

		await page.keyboard.press("Control+Shift+T");
		await expect(html).toHaveClass(/dark/);
	});
});

// ─── Format Selector ─────────────────────────────────────────────────────────

test.describe("Format selector", () => {
	test("should have a format selector", async ({ page }) => {
		await expect(page.getByTestId("format-selector")).toBeVisible();
	});

	test("should default to JSON String format", async ({ page }) => {
		await expect(page.getByTestId("format-selector")).toContainText("JSON");
	});

	test("should switch to URL Encode format", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("URL Encode").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello World");
		await expect(output).toHaveValue("Hello%20World");
	});

	test("should switch to Base64 format", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Base64").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello World");
		await expect(output).toHaveValue("SGVsbG8gV29ybGQ=");
	});

	test("should switch to HTML Entities format", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("HTML Entities").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('<script>alert("xss")</script>');
		await expect(output).toHaveValue(
			"&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
		);
	});

	test("should switch to Unicode Escape format", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Unicode Escape").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello 你好");
		await expect(output).toHaveValue("Hello \\u4F60\\u597D");
	});

	test("should switch to Hex Dump format", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Hex Dump").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hi");
		await expect(output).toHaveValue("48 69");
	});

	test("should decode URL encoded string", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("URL Encode").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello%20World");
		await expect(output).toHaveValue("Hello World");
	});

	test("should decode Base64 string", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Base64").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("SGVsbG8gV29ybGQ=");
		await expect(output).toHaveValue("Hello World");
	});

	test("should decode Unicode Escape string", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Unicode Escape").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello \\u4F60\\u597D");
		await expect(output).toHaveValue("Hello 你好");
	});

	test("should decode Hex Dump string", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Hex Dump").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("48 69");
		await expect(output).toHaveValue("Hi");
	});

	test("should decode HTML Entities string", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("HTML Entities").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("&lt;div&gt;Hello&lt;/div&gt;");
		await expect(output).toHaveValue("<div>Hello</div>");
	});

	test("should cycle format via Ctrl+Shift+F", async ({ page }) => {
		// Starts at JSON
		await expect(page.getByTestId("format-selector")).toContainText("JSON");

		// Cycle to URL
		await page.keyboard.press("Control+Shift+F");
		await expect(page.getByTestId("format-selector")).toContainText("URL");

		// Cycle to B64
		await page.keyboard.press("Control+Shift+F");
		await expect(page.getByTestId("format-selector")).toContainText("B64");
	});

	test("should close format dropdown on outside click", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		// Dropdown should be visible
		await expect(page.getByText("URL Encode")).toBeVisible();

		// Click outside
		await page.locator("body").click({ position: { x: 10, y: 10 } });
		// Dropdown options should disappear (only the button text remains)
		await expect(page.locator(".animate-fade-in-scale")).not.toBeVisible();
	});
});

// ─── History ─────────────────────────────────────────────────────────────────

test.describe("History", () => {
	test("should have a history toggle button", async ({ page }) => {
		await expect(page.getByTestId("history-toggle")).toBeVisible();
	});

	test("should open history panel on click", async ({ page }) => {
		await page.getByTestId("history-toggle").click();
		await expect(page.getByText("No history yet")).toBeVisible();
	});

	test("should open history panel via Ctrl+Shift+H", async ({ page }) => {
		await page.keyboard.press("Control+Shift+H");
		await expect(page.getByText("No history yet")).toBeVisible();
	});

	test("should close history panel via Escape", async ({ page }) => {
		await page.getByTestId("history-toggle").click();
		await expect(page.getByText("No history yet")).toBeVisible();

		await page.keyboard.press("Escape");
		await expect(page.getByText("No history yet")).not.toBeVisible();
	});

	test("should close history panel via backdrop click", async ({ page }) => {
		await page.getByTestId("history-toggle").click();
		await expect(page.getByText("No history yet")).toBeVisible();

		// Click backdrop (the overlay behind the panel)
		await page.locator(".backdrop-blur-\\[2px\\]").click({ force: true });
		await expect(page.getByText("No history yet")).not.toBeVisible();
	});

	test("should show empty state message", async ({ page }) => {
		await page.getByTestId("history-toggle").click();
		await expect(page.getByText("No history yet")).toBeVisible();
		await expect(
			page.getByText("Your conversions will appear here"),
		).toBeVisible();
	});

	test("should show history footer with privacy notice", async ({ page }) => {
		await page.getByTestId("history-toggle").click();
		await expect(
			page.getByText("History is stored locally"),
		).toBeVisible();
	});
});

// ─── Keyboard Shortcuts (Enhanced) ──────────────────────────────────────────

test.describe("Enhanced keyboard shortcuts", () => {
	test("should toggle history panel via Ctrl+Shift+H toggle", async ({
		page,
	}) => {
		// Open
		await page.keyboard.press("Control+Shift+H");
		await expect(page.getByText("No history yet")).toBeVisible();

		// Close via same shortcut
		await page.keyboard.press("Control+Shift+H");
		await expect(page.getByText("No history yet")).not.toBeVisible();
	});
});

// ─── Format Error Handling ──────────────────────────────────────────────────

test.describe("Format error handling", () => {
	test("should show error for invalid Base64 in deserialize mode", async ({
		page,
	}) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Base64").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		await input.fill("!!!invalid-base64!!!");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should show error for invalid Hex Dump in deserialize mode", async ({
		page,
	}) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Hex Dump").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		await input.fill("ZZZZ");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should show error for odd-length hex in deserialize mode", async ({
		page,
	}) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Hex Dump").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		await input.fill("4F6");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});

	test("should show error for invalid URL-encoded string in deserialize mode", async ({
		page,
	}) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("URL Encode").click();
		await page.getByRole("button", { name: "Deserialize" }).click();

		const input = page.getByTestId("input-textarea");
		await input.fill("%ZZ");
		await expect(page.getByTestId("error-message")).toBeVisible();
	});
});

// ─── Format Roundtrips ──────────────────────────────────────────────────────

test.describe("Format roundtrips", () => {
	test("should roundtrip URL Encode", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("URL Encode").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello World & More?");
		await expect(output).not.toHaveValue("");
		const encoded = await output.inputValue();

		await page.getByRole("button", { name: "Deserialize" }).click();
		await input.fill(encoded);
		await expect(output).toHaveValue("Hello World & More?");
	});

	test("should roundtrip Base64", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Base64").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello 你好");
		await expect(output).not.toHaveValue("");
		const encoded = await output.inputValue();

		await page.getByRole("button", { name: "Deserialize" }).click();
		await input.fill(encoded);
		await expect(output).toHaveValue("Hello 你好");
	});

	test("should roundtrip HTML Entities", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("HTML Entities").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill('<a href="test">link & more</a>');
		await expect(output).not.toHaveValue("");
		const encoded = await output.inputValue();

		await page.getByRole("button", { name: "Deserialize" }).click();
		await input.fill(encoded);
		await expect(output).toHaveValue('<a href="test">link & more</a>');
	});

	test("should roundtrip Hex Dump", async ({ page }) => {
		await page.getByTestId("format-selector").click();
		await page.getByText("Hex Dump").click();

		const input = page.getByTestId("input-textarea");
		const output = page.getByTestId("output-textarea");

		await input.fill("Hello");
		await expect(output).not.toHaveValue("");
		const encoded = await output.inputValue();

		await page.getByRole("button", { name: "Deserialize" }).click();
		await input.fill(encoded);
		await expect(output).toHaveValue("Hello");
	});
});

// ─── UI Elements ────────────────────────────────────────────────────────────

test.describe("UI elements", () => {
	test("should display the title", async ({ page }) => {
		await expect(page.getByText("Text Serialize")).toBeVisible();
	});

	test("should display the subtitle", async ({ page }) => {
		await expect(
			page.getByText("Paste any text, get a safe serialized string."),
		).toBeVisible();
	});

	test("should display privacy notice", async ({ page }) => {
		await expect(
			page.getByText("Runs entirely in your browser"),
		).toBeVisible();
	});

	test("should have input placeholder in serialize mode", async ({ page }) => {
		await expect(
			page.getByPlaceholder("Paste your text here..."),
		).toBeVisible();
	});

	test("should have output placeholder", async ({ page }) => {
		await expect(
			page.getByPlaceholder("Output will appear here..."),
		).toBeVisible();
	});

	test("should have input placeholder in deserialize mode", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "Deserialize" }).click();
		await expect(
			page.getByPlaceholder('Paste a JSON string (e.g. "Hello\\nWorld")...'),
		).toBeVisible();
	});

	test("should show 0 characters initially", async ({ page }) => {
		await expect(page.getByText("0 characters").first()).toBeVisible();
	});
});
