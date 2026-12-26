import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getEnv } from "@mailflare/plugin-sdk/host/lib/cloudflare";
import { requireSessionUser } from "@mailflare/plugin-sdk/host/lib/api/auth";
import { getDb } from "@mailflare/plugin-sdk/host/db";
import { auditLogs, driveItemRecords, driveItems } from "@mailflare/plugin-sdk/host/db/schema";
import { getService } from "@mailflare/plugin-sdk/host/lib/apps/registers";
import { appGate } from "@mailflare/plugin-sdk/host/lib/apps/gate";
import { isMissingTableError } from "@mailflare/plugin-sdk/host/lib/database-errors";

function canReadBoard(user: { role: string; associationRole?: string | null }) {
	return user.role === "admin" || user.associationRole === "board" || user.associationRole === "officer" || user.associationRole === "manager";
}

async function getHandler(request: Request) {
	const env = getEnv();
	const auth = await requireSessionUser(env, request);
	if (auth.error) return auth.error;
	if (!canReadBoard(auth.user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	const meetings = await getService<{ listUpcoming(env: unknown): Promise<unknown[]>; minutesDue(env: unknown): Promise<unknown[]> }>(env, "meetings.v1");
	const membership = await getService<{ listOfficers(env: unknown): Promise<unknown[]> }>(env, "membership.v1");
	const notices = await getService<{ listBatches(env: unknown): Promise<unknown[]> }>(env, "notices.v1");
	const recent = await getDb(env).select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(20);
	let unlockedRecords: { itemId: string; name: string }[] = [];
	try {
		const records = await getDb(env).select({ itemId: driveItemRecords.itemId, locked: driveItemRecords.locked, sharedDriveId: driveItemRecords.sharedDriveId, name: driveItems.name }).from(driveItemRecords).innerJoin(driveItems, eq(driveItems.id, driveItemRecords.itemId));
		unlockedRecords = records.filter((row) => row.sharedDriveId && !row.locked).slice(0, 20).map((row) => ({ itemId: row.itemId, name: row.name }));
	} catch (error) {
		if (!isMissingTableError(error)) throw error;
	}
	return NextResponse.json({
		meetings: meetings ? await meetings.listUpcoming(env) : [],
		minutesDue: meetings ? await meetings.minutesDue(env) : [],
		officers: membership ? await membership.listOfficers(env) : [],
		notices: notices ? await notices.listBatches(env) : [],
		unlockedRecords,
		audit: recent,
		apps: {
			email: !!notices,
			calendar: !!meetings,
			membership: !!membership,
			drive: !!(await getService(env, "records.v1")),
		},
	});
}

export const GET = appGate("app-board", getHandler);
