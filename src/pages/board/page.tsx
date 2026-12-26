"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Panel } from "@mailflare/plugin-sdk/host/design-system";
import { authFetch } from "@mailflare/plugin-sdk/host/lib/auth/client";
import { useLanguage } from "@mailflare/plugin-sdk/host/components/language-provider";

type Home = {
	meetings: { eventId: string; meetingType: string; noticeSentAt: string | null; packetItemId: string | null; event: { title: string; startsAt: string } }[];
	minutesDue: { eventId: string; minutesDueAt: string | null }[];
	officers: { id: string; office: string; name: string }[];
	notices: { id: string; subject: string }[];
	unlockedRecords: { itemId: string; name: string }[];
	audit: { id: string; action: string; createdAt: string }[];
	apps: { email: boolean; calendar: boolean; membership: boolean; drive: boolean };
};

export default function BoardPage() {
	const { t } = useLanguage();
	const [home, setHome] = useState<Home | null>(null);

	useEffect(() => {
		void authFetch("/api/board").then(async (response) => {
			if (!response.ok) return;
			setHome(await response.json() as Home);
		});
	}, []);

	const unfiled = home?.meetings.filter((meeting) => !meeting.packetItemId) ?? [];
	const unsent = home?.meetings.filter((meeting) => !meeting.noticeSentAt) ?? [];

	return (
		<div className="mx-auto max-w-5xl space-y-6 p-6">
			<PageHeader title={t("board.title")} description={t("board.description")} />
			<div className="flex flex-wrap gap-3 text-sm">
				{home?.apps.email && <Link className="text-accent" href="/inbox">{t("board.compose")}</Link>}
				{home?.apps.calendar && <Link className="text-accent" href="/calendar/meetings">{t("calendar.association")}</Link>}
				{home?.apps.drive && <Link className="text-accent" href="/drive?view=shared-drives">{t("drive.sharedDrives")}</Link>}
				{home?.apps.membership && <Link className="text-accent" href="/membership">{t("membership.title")}</Link>}
				{home?.apps.email && <Link className="text-accent" href="/notices">{t("notices.title")}</Link>}
			</div>
			{home?.apps.calendar && (
				<Panel className="space-y-2 p-4">
					<p className="font-medium text-fg">{t("board.nextMeetings")}</p>
					{home.meetings.map((meeting) => <p key={meeting.eventId} className="text-sm">{meeting.event.title} · {meeting.meetingType}</p>)}
					{unsent.length > 0 && <p className="text-sm text-fg-muted">{t("board.noticeDeadlines")}: {unsent.length}</p>}
					{home.minutesDue.length > 0 && <p className="text-sm text-fg-muted">{t("board.minutesDue")}: {home.minutesDue.length}</p>}
					{unfiled.length > 0 && <p className="text-sm text-fg-muted">{t("board.unfiledPackets")}: {unfiled.length}</p>}
				</Panel>
			)}
			{home?.apps.membership && (
				<Panel className="space-y-2 p-4">
					<p className="font-medium text-fg">{t("board.officers")}</p>
					{home.officers.length === 0 && <p className="text-sm text-fg-muted">{t("board.vacantOffices")}</p>}
					{home.officers.map((officer) => <p key={officer.id} className="text-sm">{officer.office}: {officer.name}</p>)}
				</Panel>
			)}
			{home?.apps.drive && (
				<Panel className="space-y-2 p-4">
					<p className="font-medium text-fg">{t("board.unlockedRecords")}</p>
					{(home.unlockedRecords ?? []).length === 0 && <p className="text-sm text-fg-muted">{t("board.noUnlockedRecords")}</p>}
					{(home.unlockedRecords ?? []).map((record) => <p key={record.itemId} className="text-sm">{record.name}</p>)}
				</Panel>
			)}
			{home?.apps.email && (
				<Panel className="space-y-2 p-4">
					<p className="font-medium text-fg">{t("notices.title")}</p>
					{home.notices.slice(0, 5).map((notice) => <p key={notice.id} className="text-sm">{notice.subject}</p>)}
				</Panel>
			)}
			<Panel className="space-y-2 p-4">
				<p className="font-medium text-fg">{t("board.audit")}</p>
				{home?.audit.map((row) => <p key={row.id} className="text-sm text-fg-muted">{row.action}</p>)}
			</Panel>
		</div>
	);
}
