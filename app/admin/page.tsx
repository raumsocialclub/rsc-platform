import type { Metadata } from "next";
import { DashboardView } from "@/components/admin/DashboardView";
import { dashboardStats, type Range } from "@/lib/admin/stats";
import { todayKst } from "@/lib/calendar/grid";
import { listEvents, listTeammates } from "@/lib/calendar/queries";

export const metadata: Metadata = { title: "대시보드" };

/** 대시보드: 실제 결제·예약·회원·상담 데이터 집계 (?range=month|last|year) */
export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range } = await searchParams;
  const r: Range = range === "last" || range === "year" ? range : "month";
  const today = todayKst();
  // M31: 오늘 팀 일정(미팅 · 상담 · 행사 + 소식 글 행사) 카드
  const [stats, events, teammates] = await Promise.all([dashboardStats(r), listEvents(today, today), listTeammates()]);
  return <DashboardView s={stats} today={{ date: today, events, names: Object.fromEntries(teammates.map((t) => [t.id, t.name])) }} />;
}
