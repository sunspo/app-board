import { definePlugin } from "@mailflare/plugin-sdk";

export default definePlugin({
	id: "app-board",
	version: "1.0.0-capri.1",
	mailflare: ">=0.5.0",
	name: "Board",
	description: "Meetings, notices, records, and officer work for the association.",
	capabilities: [],
	registers: {},
});
