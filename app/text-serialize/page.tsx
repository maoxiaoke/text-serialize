import type { Metadata } from "next";
import { TextSerialize } from "@/components/text-serialize/text-serialize";

export const metadata: Metadata = {
	title: "Text Serialize — Paste any text, get a safe serialized string",
	description:
		"Convert raw text to a properly escaped JSON string literal. Handles newlines, quotes, backslashes, Unicode and all special characters. 100% client-side, zero server interaction.",
};

export default function TextSerializePage() {
	return <TextSerialize />;
}
