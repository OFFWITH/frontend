"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PersonInput } from "@/components/Input/PersonFormCard";

type StatKey = "tension" | "wallet" | "joojub" | "mental" | "info";
type ApiStatKey =
  | "offline_energy"
  | "spending_power"
  | "fan_expression"
  | "mental_defense"
  | "information_power";

interface ApiStatItem {
  score: number;
  description: string;
}

interface ApiCharacterInfo {
  character_id: number;
  name: string;
  description: string;
  keywords: string[];
  image_url?: string;
}

interface ApiMemberAnalysis {
  member_id: number;
  name: string;
  day_pillar?: string;
  character: ApiCharacterInfo;
  stats: Record<ApiStatKey, ApiStatItem>;
}

interface ApiPairCompatibility {
  pair_id: number;
  member_ids: number[];
  description: string;
  badge: string;
}

interface ApiOverallCompatibility {
  description: string;
  badge: string;
}

interface ApiCompatibilityInfo {
  pairs?: ApiPairCompatibility[];
  overall?: ApiOverallCompatibility;
  stats?: Partial<Record<ApiStatKey, number>>;
  total_score?: number;
  summary?: string;
  total_badge?: string;
}

interface ApiAnalysisResponse {
  analysis_id: string;
  analysis_type: string;
  member_count: number;
  members: ApiMemberAnalysis[];
  compatibility?: ApiCompatibilityInfo | null;
  caution?: string | null;
  tip?: string | null;
}

interface StatDetail {
  key: StatKey;
  label: string;
  radarLabel: string;
  score: number;
  summary: string;
}

interface MemberAnalysis {
  person: PersonInput;
  memberId: number;
  displayName: string;
  dayPillar?: string;
  archetypeTitle: string;
  archetypeDesc: string;
  imageUrl?: string;
  tags: string[];
  stats: StatDetail[];
}

interface MatchSectionData {
  id: string;
  label: string;
  ganji: string;
  headline: string;
  description: string;
  score: number;
  badge: string;
  cautionTitle: string;
  cautionTip: string;
}

const STAT_META: {
  key: StatKey;
  apiKey: ApiStatKey;
  label: string;
  radarLabel: string;
}[] = [
  {
    key: "tension",
    apiKey: "offline_energy",
    label: "오프 텐션",
    radarLabel: "오프 텐션",
  },
  {
    key: "wallet",
    apiKey: "spending_power",
    label: "지갑 화력",
    radarLabel: "지갑 화력",
  },
  {
    key: "joojub",
    apiKey: "fan_expression",
    label: "주접 방식",
    radarLabel: "주접 방식",
  },
  {
    key: "mental",
    apiKey: "mental_defense",
    label: "멘탈 방어",
    radarLabel: "멘탈 방어",
  },
  {
    key: "info",
    apiKey: "information_power",
    label: "정보력",
    radarLabel: "티켓팅·정보력",
  },
];

function formatBirthSummary(person: PersonInput): string {
  const raw = String(person.birth_date ?? "").replace(/\D/g, "");
  const dateText =
    raw.length === 8
      ? `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)}`
      : raw;

  const genderText = person.gender === "FEMALE" ? "여" : "남";

  const cleanTime = String(person.birth_time ?? "").replace(/\D/g, "");
  const timeText = person.isTimeUnknown
    ? "시각 모름"
    : cleanTime.length >= 4
      ? `${cleanTime.slice(0, 2)}:${cleanTime.slice(2, 4)}`
      : String(person.birth_time ?? "").trim();

  return `${person.name} (${dateText} · ${genderText} · ${timeText})`;
}

function mapMemberFromApi(
  apiMember: ApiMemberAnalysis,
  person: PersonInput | undefined,
  index: number
): MemberAnalysis {
  const displayName = apiMember.name || person?.name || `${index + 1}번째 사람`;

  const stats: StatDetail[] = STAT_META.map((meta) => {
    const statItem = apiMember.stats[meta.apiKey];
    return {
      key: meta.key,
      label: meta.label,
      radarLabel: meta.radarLabel,
      score: statItem?.score ?? 0,
      summary: statItem?.description ?? "",
    };
  });

  const tags = (apiMember.character.keywords ?? []).map((kw) =>
    kw.startsWith("#") ? kw : `#${kw}`
  );

  return {
    person: person ?? {
      id: `member-${apiMember.member_id ?? index + 1}`,
      name: displayName,
      gender: "FEMALE",
      birth_date: "",
      calendar_type: "SOLAR",
      birth_time: "",
      isTimeUnknown: false,
    },
    memberId: apiMember.member_id ?? index + 1,
    displayName,
    dayPillar: apiMember.day_pillar,
    archetypeTitle: apiMember.character.name,
    archetypeDesc: apiMember.character.description,
    imageUrl: apiMember.character.image_url,
    tags,
    stats,
  };
}

function buildMatchSections(
  apiResult: ApiAnalysisResponse,
  analyses: MemberAnalysis[]
): MatchSectionData[] {
  const compat = apiResult.compatibility ?? null;
  const ganjiAll = analyses
    .map((m) => m.dayPillar)
    .filter((p): p is string => Boolean(p))
    .join(" · ");
  const cautionText = apiResult.caution ?? "";
  const tipText = apiResult.tip ?? "";

  if (apiResult.analysis_type === "individual" || analyses.length === 1) {
    const solo = analyses[0];
    const avgScore =
      solo && solo.stats.length > 0
        ? Math.round(
            solo.stats.reduce((sum, item) => sum + item.score, 0) /
              solo.stats.length
          )
        : 0;

    return [
      {
        id: "individual",
        label: `${solo?.displayName ?? "개인"} 분석`,
        ganji: solo?.dayPillar ?? "",
        headline: solo?.archetypeTitle ?? "",
        description: compat?.summary || solo?.archetypeDesc || "",
        score: typeof compat?.total_score === "number" ? compat.total_score : avgScore,
        badge: compat?.total_badge || "개인 사주 분석",
        cautionTitle: cautionText,
        cautionTip: tipText,
      },
    ];
  }

  const sections: MatchSectionData[] = [];
  const totalScore =
    typeof compat?.total_score === "number" ? compat.total_score : 0;
  const totalBadge = compat?.total_badge ?? "";
  const totalSummary = compat?.summary ?? "";

  if (compat?.overall) {
    sections.push({
      id: "overall",
      label: analyses.length >= 3 ? `전체 (${analyses.length}인)` : "종합 궁합",
      ganji: ganjiAll,
      headline: compat.overall.badge || totalBadge,
      description: compat.overall.description || totalSummary,
      score: totalScore,
      badge: compat.overall.badge || totalBadge,
      cautionTitle: cautionText,
      cautionTip: tipText,
    });
  }

  const memberById = new Map(analyses.map((m) => [m.memberId, m]));
  (compat?.pairs ?? []).forEach((pair) => {
    const pairMembers = pair.member_ids
      .map((id) => memberById.get(id))
      .filter((m): m is MemberAnalysis => Boolean(m));
    const pairLabel =
      pairMembers.length > 0
        ? pairMembers.map((m) => m.displayName).join(" X ")
        : `조합 ${pair.pair_id}`;
    const pairGanji = pairMembers
      .map((m) => m.dayPillar)
      .filter((p): p is string => Boolean(p))
      .join(" · ");

    sections.push({
      id: `pair-${pair.pair_id}`,
      label: pairLabel,
      ganji: pairGanji,
      headline: pair.badge,
      description: pair.description,
      score: totalScore,
      badge: pair.badge || totalBadge,
      cautionTitle: cautionText,
      cautionTip: tipText,
    });
  });

  if (sections.length === 0) {
    sections.push({
      id: "group-fallback",
      label: analyses.map((m) => m.displayName).join(" · "),
      ganji: ganjiAll,
      headline: totalBadge,
      description: totalSummary,
      score: totalScore,
      badge: totalBadge,
      cautionTitle: cautionText,
      cautionTip: tipText,
    });
  }

  return sections;
}

export default function ResultPage() {
  const router = useRouter();
  const [membersInput, setMembersInput] = useState<PersonInput[]>([]);
  const [apiResult, setApiResult] = useState<ApiAnalysisResponse | null>(null);
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [expandedStats, setExpandedStats] = useState<Record<StatKey, boolean>>({
    tension: false,
    wallet: false,
    joojub: false,
    mental: false,
    info: false,
  });
  const [copied, setCopied] = useState(false);
  const [shareImageUrl, setShareImageUrl] = useState<string | null>(null);
  const radarRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedMembers = sessionStorage.getItem("offwith_members");
    if (savedMembers) {
      setMembersInput(JSON.parse(savedMembers) as PersonInput[]);
    }

    const savedResult = sessionStorage.getItem("offwith_analysis_result");
    if (savedResult) {
      setApiResult(JSON.parse(savedResult) as ApiAnalysisResponse);
    }
  }, []);

  const analyses = useMemo(() => {
    if (!apiResult?.members?.length) return [];
    return apiResult.members.map((apiMember, idx) =>
      mapMemberFromApi(apiMember, membersInput[idx], idx)
    );
  }, [apiResult, membersInput]);

  const matches = useMemo(() => {
    if (!apiResult || analyses.length === 0) return [];
    return buildMatchSections(apiResult, analyses);
  }, [apiResult, analyses]);

  useEffect(() => {
    if (matches.length > 0) {
      setSelectedMatchId(matches[0].id);
    }
    setActiveMemberIdx(0);
  }, [matches]);

  const currentMember = analyses[activeMemberIdx];
  const currentMatch =
    matches.find((item) => item.id === selectedMatchId) ?? matches[0];

  const toggleStat = (key: StatKey) => {
    setExpandedStats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenShareModal = () => {
    if (typeof document === "undefined" || analyses.length === 0) return;

    const count = analyses.length;
    const isTwoRow = count >= 3;

    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = isTwoRow ? 1040 : 780;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FAFAFA";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#320C35";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 36);
    ctx.fill();
    ctx.stroke();

    const headerY = 62;
    ctx.fillStyle = "#320C35";
    ctx.beginPath();
    ctx.roundRect(56, headerY, 134, 42, 21);
    ctx.fill();

    ctx.fillStyle = "#F2EEBF";
    ctx.font = "800 17px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("OFFWITH", 123, headerY + 27);

    ctx.fillStyle = "#320C35";
    ctx.textAlign = "left";
    ctx.font = "800 26px sans-serif";
    ctx.fillText("우리 오프 같이 뛰어도 될까?", 206, headerY + 32);

    const gridX = 56;
    const gridY = 128;
    const gridW = canvas.width - 112;
    const gap = 20;

    const cols = count === 1 ? 1 : 2;
    const rows = count >= 3 ? 2 : 1;
    const cardW = cols === 1 ? Math.min(360, gridW) : (gridW - gap) / 2;
    const cardH = 350;
    const startX = cols === 1 ? gridX + (gridW - cardW) / 2 : gridX;

    analyses.slice(0, 4).forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gap);
      const cy = gridY + row * (cardH + gap);

      ctx.fillStyle = "#FCFBF7";
      ctx.strokeStyle = "rgba(50, 12, 53, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#320C35";
      ctx.textAlign = "left";
      ctx.font = "800 18px sans-serif";
      ctx.fillText(item.displayName, cx + 22, cy + 36);

      ctx.fillStyle = idx === 0 ? "#320C35" : "#EFE9B8";
      ctx.strokeStyle = "#320C35";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx + cardW - 26, cy + 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const circleR = 64;
      const circleX = cx + cardW / 2;
      const circleY = cy + 124;
      ctx.fillStyle = "#EFE9B8";
      ctx.strokeStyle = "#320C35";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(circleX, circleY, circleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#320C35";
      ctx.textAlign = "center";
      ctx.font = "800 22px sans-serif";
      ctx.fillText(item.archetypeTitle, circleX, cy + 228);

      ctx.fillStyle = "rgba(50, 12, 53, 0.85)";
      ctx.font = "700 20px sans-serif";
      const plainDesc = item.archetypeDesc.replace(/\s+/g, " ").trim();
      const charsPerLine = 10;
      const chunkLines: string[] = [];

      for (let i = 0; i < plainDesc.length; i += charsPerLine) {
        chunkLines.push(plainDesc.slice(i, i + charsPerLine).trim());
      }

      const lineGap = 28;
      const startTextY = cy + 264;
      const maxAvailableLines = Math.max(
        1,
        Math.floor((cy + cardH - 18 - startTextY) / lineGap)
      );

      chunkLines
        .filter(Boolean)
        .slice(0, maxAvailableLines)
        .forEach((line, lIdx) => {
          ctx.fillText(line, circleX, startTextY + lIdx * lineGap);
        });
    });

    const summaryY = gridY + rows * (cardH + gap) + 18;
    const scoreNum =
      typeof apiResult?.compatibility?.total_score === "number"
        ? apiResult.compatibility.total_score
        : currentMatch?.score ?? 0;
    const badgeLabel =
      apiResult?.compatibility?.total_badge || currentMatch?.badge || "";

    ctx.fillStyle = "#320C35";
    ctx.textAlign = "left";
    ctx.font = "800 28px sans-serif";
    ctx.fillText(`총평 : ${scoreNum}점`, 56, summaryY + 34);

    if (badgeLabel) {
      ctx.font = "800 17px sans-serif";
      const badgeW = Math.max(150, ctx.measureText(badgeLabel).width + 40);
      const badgeX = canvas.width - 56 - badgeW;
      const badgeY = summaryY + 4;

      ctx.fillStyle = "#EFE9B8";
      ctx.strokeStyle = "#320C35";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, 42, 21);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#320C35";
      ctx.textAlign = "center";
      ctx.fillText(badgeLabel, badgeX + badgeW / 2, badgeY + 27);
    }

    const barX = 56;
    const barY = summaryY + 76;
    const barW = canvas.width - 112;
    const clamped = Math.min(100, Math.max(0, scoreNum));
    const handleX = barX + (barW * clamped) / 100;

    ctx.fillStyle = "#EFE9B8";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 10, 5);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#320C35";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(handleX, barY + 5, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(50, 12, 53, 0.5)";
    ctx.font = "500 15px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("0", barX, barY + 34);
    ctx.textAlign = "right";
    ctx.fillText("100", barX + barW, barY + 34);

    setShareImageUrl(canvas.toDataURL("image/png"));
  };

  const center = 130;
  const maxRadius = 78;
  const polygonPoints = useMemo(() => {
    if (!currentMember) return "";
    return currentMember.stats
      .map((stat, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const r = (stat.score / 100) * maxRadius;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [currentMember]);

  const handleRadarPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!radarRef.current || analyses.length <= 1) return;
    const rect = radarRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const nextIdx = Math.min(
      analyses.length - 1,
      Math.max(0, Math.floor((relX / rect.width) * analyses.length))
    );
    setActiveMemberIdx(nextIdx);
  };

  if (!currentMember) {
    return null;
  }

  const totalScoreDisplay =
    typeof apiResult?.compatibility?.total_score === "number"
      ? apiResult.compatibility.total_score
      : currentMatch?.score ?? 0;
  const totalBadgeDisplay =
    apiResult?.compatibility?.total_badge || currentMatch?.badge || "";
  const totalSummaryDisplay =
    apiResult?.compatibility?.summary || currentMatch?.description || "";

  return (
    <div className="space-y-5 pt-5 pb-8">
      <div>
        <button
          type="button"
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-1.5 py-1 text-lg font-bold text-[#320C35] transition hover:opacity-70"
          aria-label="입력 페이지로 돌아가기"
        >
          <span>←</span>
        </button>
      </div>

      <section>
        <h1 className="text-[28px] font-extrabold tracking-tight text-[#320C35]">
          우리 오프 같이 뛰어도 될까?
        </h1>
        {membersInput.length > 0 && (
          <div className="mt-3.5 rounded-2xl border border-[#320C35]/15 bg-white px-4 py-3.5 text-sm font-semibold leading-relaxed text-[#320C35]">
            {membersInput.map((person, idx) => (
              <div key={person.id || idx}>{formatBirthSummary(person)}</div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            01 · 덕질 메이트 유형 카드
          </h2>
          <span className="rounded-full bg-[#F2EEBF] px-2.5 py-0.5 text-[11px] font-bold text-[#320C35]">
            {apiResult?.member_count ?? analyses.length}인 분석
          </span>
        </div>

        <div
          className={`grid gap-3 ${
            analyses.length === 1 ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {analyses.map((item, idx) => {
            const isSelected = idx === activeMemberIdx;
            return (
              <div
                key={item.memberId}
                onClick={() => setActiveMemberIdx(idx)}
                className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3.5 transition ${
                  isSelected
                    ? "border-[#320C35] bg-[#FAFAFA]"
                    : "border-[#320C35]/15 bg-white hover:border-[#320C35]/40"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#320C35]">
                      {item.displayName}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full border border-[#320C35] ${
                        idx === 0 ? "bg-[#320C35]" : "bg-[#F2EEBF]"
                      }`}
                    />
                  </div>

                  <div className="mx-auto my-3.5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#320C35] bg-[#EFE9B8] text-xs font-extrabold text-[#320C35]">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.archetypeTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-2 text-center break-keep">
                        {item.displayName}
                      </span>
                    )}
                  </div>

                  <h3 className="text-center text-sm font-extrabold text-[#320C35]">
                    {item.archetypeTitle}
                  </h3>
                  <p className="mt-1.5 text-center text-[11px] leading-relaxed text-[#320C35]/75">
                    {item.archetypeDesc}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#320C35]/15 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#320C35]/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {currentMatch && (
        <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#320C35]">
              02 · 서로의 궁합
            </h2>
            {currentMatch.ganji && (
              <span className="rounded-xl border border-[#320C35]/15 bg-[#FAFAFA] px-3 py-1 text-xs font-bold text-[#320C35]">
                {currentMatch.ganji}
              </span>
            )}
          </div>

          {matches.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {matches.map((match) => {
                const active = match.id === currentMatch.id;
                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => setSelectedMatchId(match.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-[#320C35] bg-[#320C35] text-white"
                        : "border-[#320C35]/20 bg-white text-[#320C35] hover:bg-[#F2EEBF]/40"
                    }`}
                  >
                    {match.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-2xl border border-[#320C35]/10 bg-[#FCFBF7] p-4">
            {currentMatch.headline && (
              <h3 className="text-sm font-extrabold leading-snug text-[#320C35]">
                {currentMatch.headline}
              </h3>
            )}
            <p className="mt-2 text-xs leading-relaxed text-[#320C35]/80">
              {currentMatch.description}
            </p>
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
        <h2 className="text-lg font-extrabold text-[#320C35]">
          03 · 덕질 능력치 데이터 대시보드
        </h2>
        <p className="mt-1 text-xs text-[#320C35]/65">
          이름 칩을 누르거나 차트 위에서 탭·드래그해 비교해 보세요.
        </p>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {analyses.map((item, idx) => {
            const active = idx === activeMemberIdx;
            return (
              <button
                key={item.memberId}
                type="button"
                onClick={() => setActiveMemberIdx(idx)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#320C35] text-white"
                    : "bg-[#EFE9B8] text-[#320C35] hover:opacity-85"
                }`}
              >
                {item.displayName}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-center rounded-2xl border border-[#320C35]/10 bg-[#FCFBF7] py-3">
          <svg
            ref={radarRef}
            viewBox="0 0 260 250"
            onPointerDown={handleRadarPointerDown}
            className="w-full max-w-[260px] cursor-pointer select-none"
          >
            {[0.35, 0.7, 1].map((scale) => {
              const ringPts = STAT_META.map((_, i) => {
                const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                const r = maxRadius * scale;
                return `${center + r * Math.cos(angle)},${
                  center + r * Math.sin(angle)
                }`;
              }).join(" ");
              return (
                <polygon
                  key={scale}
                  points={ringPts}
                  fill="none"
                  stroke="#320C35"
                  strokeOpacity={0.14}
                  strokeWidth={1}
                />
              );
            })}

            {STAT_META.map((meta, i) => {
              const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
              const x2 = center + maxRadius * Math.cos(angle);
              const y2 = center + maxRadius * Math.sin(angle);
              const lx = center + (maxRadius + 24) * Math.cos(angle);
              const ly = center + (maxRadius + 20) * Math.sin(angle);
              return (
                <g key={meta.key}>
                  <line
                    x1={center}
                    y1={center}
                    x2={x2}
                    y2={y2}
                    stroke="#320C35"
                    strokeOpacity={0.14}
                    strokeWidth={1}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-[#320C35] text-[10px] font-bold"
                  >
                    {meta.radarLabel}
                  </text>
                </g>
              );
            })}

            <polygon
              points={polygonPoints}
              fill="#EFE9B8"
              fillOpacity={0.75}
              stroke="#320C35"
              strokeWidth={2}
            />
          </svg>
        </div>

        <div className="mt-4">
          <h3 className="mb-2.5 text-sm font-extrabold text-[#320C35]">
            세부 능력치
          </h3>
          <div className="space-y-2.5">
            {currentMember.stats.map((stat) => {
              const isOpen = expandedStats[stat.key];
              return (
                <div
                  key={stat.key}
                  className="rounded-2xl border border-[#320C35]/12 bg-white px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleStat(stat.key)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <span className="text-xs font-extrabold text-[#320C35]">
                      {stat.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#320C35]/55">
                      {isOpen ? "접기 ▴" : "자세히 보기 ▾"}
                    </span>
                  </button>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F2EEBF]/70">
                    <div
                      className="h-full rounded-full bg-[#320C35] transition-all duration-300"
                      style={{ width: `${stat.score}%` }}
                    />
                  </div>

                  {isOpen && (
                    <div className="mt-3 rounded-xl bg-[#EFE9B8]/80 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#320C35]">
                      <span className="mr-1.5 font-extrabold">
                        {currentMember.displayName}:
                      </span>
                      <span>{stat.summary}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {currentMatch && (
        <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-[#320C35]">
              04 · 총평 : {totalScoreDisplay}점
            </h2>
            {totalBadgeDisplay && (
              <span className="rounded-full border border-[#320C35] bg-[#EFE9B8] px-3 py-1 text-xs font-extrabold text-[#320C35]">
                {totalBadgeDisplay}
              </span>
            )}
          </div>

          <div className="mt-4">
            <div className="relative h-2 w-full rounded-full bg-[#EFE9B8]">
              <div
                className="h-2 rounded-full bg-[#EFE9B8]"
                style={{ width: `${totalScoreDisplay}%` }}
              />
              <span
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#320C35] bg-white"
                style={{ left: `${totalScoreDisplay}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-[#320C35]/50">
              <span>0</span>
              <span>100</span>
            </div>
          </div>

          {totalSummaryDisplay && (
            <div className="mt-3 rounded-2xl border border-[#320C35]/10 bg-[#FCFBF7] p-4 text-xs leading-relaxed text-[#320C35]/85">
              {totalSummaryDisplay}
            </div>
          )}
        </section>
      )}

      {currentMatch && (currentMatch.cautionTitle || currentMatch.cautionTip) && (
        <section className="rounded-3xl border border-[#320C35] bg-[#EFE9B8] p-5">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            05 · 주의할 점
          </h2>
          {currentMatch.cautionTitle && (
            <p className="mt-2 text-xs font-bold leading-relaxed text-[#320C35]">
              {currentMatch.cautionTitle}
            </p>
          )}
          {currentMatch.cautionTip && (
            <div className="mt-3.5 rounded-2xl bg-[#F9F6E2] px-4 py-3 text-xs font-bold leading-relaxed text-[#320C35]">
              💡 {currentMatch.cautionTip}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={handleCopyLink}
          className="rounded-2xl border border-[#320C35]/15 bg-white py-3.5 text-sm font-extrabold text-[#320C35] transition hover:bg-[#F2EEBF]/40 active:scale-[0.99]"
        >
          {copied ? "복사 완료!" : "링크 복사"}
        </button>
        <button
          type="button"
          onClick={handleOpenShareModal}
          className="rounded-2xl bg-[#260729] py-3.5 text-sm font-extrabold text-white transition hover:opacity-95 active:scale-[0.99]"
        >
          공유 이미지 보기 →
        </button>
      </div>

      {shareImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5"
          onClick={() => setShareImageUrl(null)}
        >
          <div
            className="w-full max-w-[390px] rounded-3xl border border-[#320C35] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#320C35]">
                공유 이미지 저장
              </h3>
              <button
                type="button"
                onClick={() => setShareImageUrl(null)}
                className="p-1 text-sm text-[#320C35]/60 hover:text-[#320C35]"
                aria-label="닫기"
              >
                ✕
              </button>
            </div>

            <p className="mt-1 text-xs text-[#320C35]/65">
              이미지를 꾹 눌러서 저장해 주세요.
            </p>

            <img
              src={shareImageUrl}
              alt="오프위드 총합 결과 공유 이미지"
              className="mt-4 w-full rounded-2xl border border-[#320C35]/15"
            />
          </div>
        </div>
      )}
    </div>
  );
}