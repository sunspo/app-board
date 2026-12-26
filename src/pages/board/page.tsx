"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { HeaderSearch } from "@mailflare/plugin-sdk/host/components/header-search";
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

const subscribeToHeaderSlot = () => () => { };
const getHeaderSlot = () => document.getElementById("board-header-slot");
const getServerHeaderSlot = () => null;

function matches(query: string, ...values: (string | null | undefined)[]) {
	if (!query) return true;
	return values.some((value) => value?.toLowerCase().includes(query));
}

function Row({ href, children }: { href?: string; children: ReactNode }) {
	const className = "flex min-h-12 items-center border-b border-line-subtle px-5 text-sm text-fg last:border-b-0";
	return href ? <Link href={href} className={`${className} hover:bg-surface-muted`}>{children}</Link> : <div className={className}>{children}</div>;
}

export default function BoardPage() {
	const { t } = useLanguage();
	const [home, setHome] = useState<Home | null>(null);
	const [search, setSearch] = useState("");
	const headerTarget = useSyncExternalStore(subscribeToHeaderSlot, getHeaderSlot, getServerHeaderSlot);
	const query = search.trim().toLowerCase();

	useEffect(() => {
		void authFetch("/api/board").then(async (response) => {
			if (!response.ok) return;
			setHome(await response.json() as Home);
		});
	}, []);

	const meetings = useMemo(() => (home?.meetings ?? []).filter((meeting) => matches(query, meeting.event.title, meeting.meetingType)), [home, query]);
	const officers = useMemo(() => (home?.officers ?? []).filter((officer) => matches(query, officer.office, officer.name)), [home, query]);
	const records = useMemo(() => (home?.unlockedRecords ?? []).filter((record) => matches(query, record.name)), [home, query]);
	const notices = useMemo(() => (home?.notices ?? []).filter((notice) => matches(query, notice.subject)), [home, query]);
	const audit = useMemo(() => (home?.audit ?? []).filter((row) => matches(query, row.action)), [home, query]);
	const unfiled = meetings.filter((meeting) => !meeting.packetItemId);
	const unsent = meetings.filter((meeting) => !meeting.noticeSentAt);

	return (
		<div className="relative flex h-full min-h-0 flex-col">
			{headerTarget && createPortal(
				<HeaderSearch value={search} onChange={setSearch} label={t("common.search")} />,
				headerTarget,
			)}
			<div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-3xl bg-surface">
				<div className="flex min-h-[4.25rem] shrink-0 items-center border-b border-line px-5 py-3">
					<h1 className="text-xl font-normal text-fg max-md:text-lg">{t("board.title")}</h1>
				</div>
				<div className="mx-auto w-full max-w-5xl space-y-6 px-5 py-6">
					<PageHeader title={t("board.title")} description={t("board.description")} className="mb-0 mt-0" />
					{home?.apps.calendar && (
						<Panel padding="none" className="overflow-hidden">
							<p className="border-b border-line-subtle px-5 py-3 font-medium text-fg">{t("board.nextMeetings")}</p>
							{meetings.length === 0 && <p className="px-5 py-3 text-sm text-fg-muted">{t("calendar.association")}</p>}
							{meetings.map((meeting) => <Row key={meeting.eventId} href="/calendar/meetings">{meeting.event.title} · {meeting.meetingType}</Row>)}
							{unsent.length > 0 && <p className="px-5 py-2 text-sm text-fg-muted">{t("board.noticeDeadlines")}: {unsent.length}</p>}
							{(home.minutesDue.length > 0) && <p className="px-5 py-2 text-sm text-fg-muted">{t("board.minutesDue")}: {home.minutesDue.length}</p>}
							{unfiled.length > 0 && <p className="px-5 py-2 text-sm text-fg-muted">{t("board.unfiledPackets")}: {unfiled.length}</p>}
						</Panel>
					)}
					{home?.apps.membership && (
						<Panel padding="none" className="overflow-hidden">
							<p className="border-b border-line-subtle px-5 py-3 font-medium text-fg">{t("board.officers")}</p>
							{officers.length === 0 && <p className="px-5 py-3 text-sm text-fg-muted">{t("board.vacantOffices")}</p>}
							{officers.map((officer) => <Row key={officer.id} href="/membership">{officer.office}: {officer.name}</Row>)}
						</Panel>
					)}
					{home?.apps.drive && (
						<Panel padding="none" className="overflow-hidden">
							<p className="border-b border-line-subtle px-5 py-3 font-medium text-fg">{t("board.unlockedRecords")}</p>
							{records.length === 0 && <p className="px-5 py-3 text-sm text-fg-muted">{t("board.noUnlockedRecords")}</p>}
							{records.map((record) => <Row key={record.itemId} href="/drive?view=shared-drives">{record.name}</Row>)}
						</Panel>
					)}
					{home?.apps.email && (
						<Panel padding="none" className="overflow-hidden">
							<p className="border-b border-line-subtle px-5 py-3 font-medium text-fg">{t("notices.title")}</p>
							{notices.length === 0 && <p className="px-5 py-3 text-sm text-fg-muted">{t("notices.description")}</p>}
							{notices.slice(0, 5).map((notice) => <Row key={notice.id} href="/notices">{notice.subject}</Row>)}
						</Panel>
					)}
					<Panel padding="none" className="overflow-hidden">
						<p className="border-b border-line-subtle px-5 py-3 font-medium text-fg">{t("board.audit")}</p>
						{audit.length === 0 && <p className="px-5 py-3 text-sm text-fg-muted">{t("board.description")}</p>}
						{audit.map((row) => <Row key={row.id}>{row.action}</Row>)}
					</Panel>
				</div>
			</div>
		</div>
	);
}
