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
		await input.fill("test");

		// Output panel is the second card-like container; its copy button appears
		const outputValue = await page.getByTestId("output-textarea").inputValue();
		expect(outputValue).toBeTruthy();

		// The output section has a button that shows when content exists
		// Find the output panel by looking for the output textarea's ancestor with the copy button
		const outputCard = page.getByTestId("output-textarea").locator("xpath=ancestor::div[contains(@class,'rounded-xl')]");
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
