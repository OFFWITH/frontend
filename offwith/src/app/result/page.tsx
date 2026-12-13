"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PersonInput } from "@/components/Input/PersonFormCard";

type StatKey = "tension" | "wallet" | "joojub" | "mental" | "info";

interface StatDetail {
  key: StatKey;
  label: string;
  radarLabel: string;
  score: number;
  summary: string;
}

interface MemberAnalysis {
  person: PersonInput;
  archetypeTitle: string;
  archetypeDesc: string;
  tags: string[];
  stats: StatDetail[];
}

interface PairMatch {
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

const STAT_META: { key: StatKey; label: string; radarLabel: string }[] = [
  { key: "tension", label: "오프 텐션", radarLabel: "오프 텐션" },
  { key: "wallet", label: "지갑 화력", radarLabel: "지갑 화력" },
  { key: "joojub", label: "주접 방식", radarLabel: "주접 방식" },
  { key: "mental", label: "멘탈 방어", radarLabel: "멘탈 방어" },
  { key: "info", label: "정보력", radarLabel: "티켓팅·정보력" },
];

const ARCHETYPE_POOL = [
  {
    title: "과몰입 서사 맛집",
    desc: "떡밥 한 컷에서 서사 세 줄을 뽑아내며 덕질의 깊이를 채우는 감성 아카이버.",
    tags: ["#순덕과몰입", "#동선완벽주의", "#지갑방어형"],
  },
  {
    title: "포도알 헌터",
    desc: "피켓팅 정각 0.1초 승부에서 빛을 발하는 결단력 만렙의 현장 직관러.",
    tags: ["#이선좌격파", "#새벽광클장인", "#현장직관파"],
  },
  {
    title: "강철 멘탈 대기장인",
    desc: "긴 대기 시간과 돌발 스케줄 변경에도 흔들리지 않고 옆 사람을 안심시키는 든든한 버팀목.",
    tags: ["#대기시간순삭", "#컨디션관리왕", "#평화주의자"],
  },
  {
    title: "현장 도파민 메이커",
    desc: "특유의 리액션과 텐션으로 오프 현장 분위기를 단숨에 끌어올리는 무드 메이커.",
    tags: ["#현장텐션만렙", "#포카교환고수", "#직관행복전도사"],
  },
];

const GANJI_POOL = ["戊辰 · 癸卯", "壬申 · 戊辰", "甲子 · 丁巳", "丙寅 · 辛酉"];

const DEFAULT_MEMBERS: PersonInput[] = [
  {
    id: "default-1",
    name: "이승민",
    gender: "FEMALE",
    birthDate: "20030823",
    calendarType: "SOLAR",
    birthTime: "0952",
    isTimeUnknown: false,
  },
  {
    id: "default-2",
    name: "원빈",
    gender: "MALE",
    birthDate: "20020302",
    calendarType: "SOLAR",
    birthTime: "",
    isTimeUnknown: true,
  },
];

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 100000;
  }
  return Math.abs(hash);
}

function formatBirthSummary(person: PersonInput): string {
  const raw = person.birthDate.replace(/\D/g, "");
  const dateText =
    raw.length === 8
      ? `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)}`
      : raw || "생년월일 미입력";
  const genderText = person.gender === "FEMALE" ? "여" : "남";
  const cleanTime = person.birthTime.replace(/\D/g, "");
  const timeText = person.isTimeUnknown
    ? "시각 모름"
    : cleanTime.length >= 4
      ? cleanTime.slice(0, 4)
      : person.birthTime || "시각 모름";

  return `${person.name || "이름 없음"} (${dateText} · ${genderText} · ${timeText})`;
}

function getStatLineComment(
  memberName: string,
  statKey: StatKey,
  score: number
): string {
  const high = score >= 78;
  switch (statKey) {
    case "tension":
      return high
        ? `사녹·음방·콘서트까지 스케줄 뜨면 일단 무조건 올출해야 직성이 풀리는 ${memberName} 스타일`
        : `무리해서 다 뛰기보단 굵직한 본공연 위주로 컨디션 조절하면서 알차게 챙기는 편`;
    case "wallet":
      return high
        ? `MD·미공포·럭드까지 싹 다 쥐어야 안심하고 필요하면 플미도 거침없이 지름`
        : `굳이 쓸데없는 데 돈 안 쓰고 진짜 소장할 핵심 굿즈만 딱 골라서 지갑 지킴`;
    case "joojub":
      return high
        ? `애정은 넘치는데 웃긴 짤이나 맥락도 서슴지 않고 밈으로 빻는 유쾌한 현장 텐션`
        : `여운을 곱씹으며 섬세하게 감상을 남기고 타이밍 맞춰 핵심만 툭 던지는 타입`;
    case "mental":
      return high
        ? `예매 실패나 줄 지연 변수가 생겨도 금방 평정심을 되찾고 다음 플랜으로 전환`
        : `현장 변수에 마음이 조금 흔들릴 수 있으니 휴식 시간과 당 충전을 미리 챙기는 게 좋음`;
    case "info":
      return high
        ? `공지·선예매·MD 수량·현장 동선까지 빠르게 파악해서 판을 정리하는 정보력`
        : `핵심 일정 위주로 차분히 체크하며 믿을 만한 메이트의 정보와 호흡을 맞추는 편`;
  }
}

function analyzeMember(person: PersonInput, index: number): MemberAnalysis {
  const seed = hashSeed(
    `${person.name}-${person.birthDate}-${person.gender}-${person.birthTime}-${index}`
  );
  const archetype = ARCHETYPE_POOL[seed % ARCHETYPE_POOL.length];

  const stats: StatDetail[] = STAT_META.map((meta, idx) => {
    const score = 58 + ((seed + idx * 17) % 38); // 58 ~ 95
    return {
      key: meta.key,
      label: meta.label,
      radarLabel: meta.radarLabel,
      score,
      summary: getStatLineComment(person.name || `${index + 1}번`, meta.key, score),
    };
  });

  return {
    person,
    archetypeTitle: archetype.title,
    archetypeDesc: archetype.desc,
    tags: archetype.tags,
    stats,
  };
}

function buildMatches(analyses: MemberAnalysis[]): PairMatch[] {
  const count = analyses.length;

  if (count === 1) {
    const solo = analyses[0];
    const soloName = solo.person.name || "첫 번째 사람";
    const seed = hashSeed(soloName + solo.person.birthDate);
    const score = 76 + (seed % 19);
    return [
      {
        id: "solo",
        label: `${soloName} 단독 오프`,
        ganji: GANJI_POOL[seed % GANJI_POOL.length],
        headline: `내 컨디션과 템포대로 자유롭게 움직이는 ${soloName} 솔로 오프`,
        description: `${soloName}님은 혼자 움직일 때 이동 속도와 굿즈·휴식 타이밍을 스스로 조절하기 좋은 흐름이에요. 무리한 스케줄보다는 좋아하는 포인트를 확실히 즐기는 원데이 플랜이 가장 잘 맞습니다.`,
        score,
        badge: score >= 85 ? "완벽 솔로 플로우" : "자유로운 오프 메이트",
        cautionTitle: "혼자 움직일수록 시간·체력 배분이 중요해요.",
        cautionTip: `현장 대기나 이동 전 물·간식·보조배터리를 미리 챙겨두면 ${soloName}님의 오프 만족도가 훨씬 올라가요!`,
      },
    ];
  }

  const pairs: PairMatch[] = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const a = analyses[i];
      const b = analyses[j];
      const nameA = a.person.name || `${i + 1}번`;
      const nameB = b.person.name || `${j + 1}번`;
      const seed = hashSeed(`${nameA}-${nameB}-${a.person.birthDate}-${b.person.birthDate}`);
      const score = 74 + (seed % 21);

      pairs.push({
        id: `pair-${i}-${j}`,
        label: `${nameA} X ${nameB}`,
        ganji: GANJI_POOL[seed % GANJI_POOL.length],
        headline: `텐션을 끌어올리는 ${nameA} × 판을 단단히 잡는 ${nameB}`,
        description: `${nameA}님이 현장의 열기와 에너지를 띄우면, ${nameB}님이 동선과 타이밍을 정리하며 균형을 맞춰 주는 조합이에요. 서로 다른 강점이 겹치기보다 보완되는 구간이 많아 함께 오프를 뛸수록 시너지가 살아납니다.`,
        score,
        badge: score >= 85 ? "찰떡 오프 메이트" : "균형 잡힌 오프 조합",
        cautionTitle: "둘 다 한정판 럭키드로우 앞에서 브레이크가 없는 조합이에요.",
        cautionTip: `오프 전 각자 포카 교환·굿즈 상한선을 미리 정해두고 서로 한 번씩 체크해 주세요!`,
      });
    }
  }

  if (count >= 3) {
    const names = analyses.map((m, idx) => m.person.name || `${idx + 1}번`);
    const groupSeed = hashSeed(names.join("-"));
    const groupScore = 78 + (groupSeed % 17);
    const ganjiSummary = analyses
      .map((_, idx) => GANJI_POOL[(groupSeed + idx) % GANJI_POOL.length].split(" · ")[0])
      .join(" · ");

    pairs.unshift({
      id: "group-all",
      label: `전체 (${count}인)`,
      ganji: ganjiSummary,
      headline: `${names.join(" · ")}, 티켓팅부터 현장 텐션까지 호흡을 맞추는 ${count}인 조합`,
      description: `${count}명이 함께 움직일 때는 각자의 강점과 역할 분담이 핵심이에요. 현장 분위기 메이킹, 동선·시간 체크, 대기 및 정산 호흡이 맞물릴수록 단체 오프의 장점이 커집니다. 중간에 잠시 쉬어가는 타임만 함께 챙겨주세요.`,
      score: groupScore,
      badge: `${count}인 시너지 조합`,
      cautionTitle: `인원이 ${count}명인 만큼 이동·집합 시간 오차가 커질 수 있어요.`,
      cautionTip: `현장 집합 장소와 역 출구 기준 시간을 미리 고정해 두면 ${count}인 오프가 훨씬 매끄러워져요!`,
    });
  }

  return pairs;
}

export default function ResultPage() {
  const router = useRouter();
  const [members, setMembers] = useState<PersonInput[]>(DEFAULT_MEMBERS);
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);
  const [selectedMatchId, setSelectedMatchId] = useState<string>("");
  const [expandedStats, setExpandedStats] = useState<Record<StatKey, boolean>>({
    tension: false,
    wallet: false,
    joojub: false,
    mental: false,
    info: false,
  });
  const [copied, setCopied] = useState(false);
  const radarRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = sessionStorage.getItem("offwith_members");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as PersonInput[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        setMembers(parsed.slice(0, 4));
      }
    } catch {
      // 파싱 실패 시 기본 샘플 유지
    }
  }, []);

  const analyses = useMemo(
    () => members.map((person, idx) => analyzeMember(person, idx)),
    [members]
  );

  const matches = useMemo(() => buildMatches(analyses), [analyses]);

  useEffect(() => {
    if (matches.length > 0) {
      setSelectedMatchId(matches[0].id);
    }
    setActiveMemberIdx(0);
  }, [matches]);

  const currentMember = analyses[activeMemberIdx] ?? analyses[0];
  const currentMatch =
    matches.find((item) => item.id === selectedMatchId) ?? matches[0];

  const toggleStat = (key: StatKey) => {
    setExpandedStats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // 레이더 차트 좌표 계산 (5각형)
  const center = 130;
  const maxRadius = 78;
  const polygonPoints = useMemo(() => {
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

  return (
    <div className="space-y-5 pt-5 pb-8">
      {/* 뒤로가기 */}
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

      {/* 상단 타이틀 & 입력 요약 */}
      <section>
        <h1 className="text-[28px] font-extrabold tracking-tight text-[#320C35]">
          우리 오프 같이 뛰어도 될까?
        </h1>
        <div className="mt-3.5 rounded-2xl border border-[#320C35]/15 bg-white px-4 py-3.5 text-sm font-semibold leading-relaxed text-[#320C35]">
          {members.map((person, idx) => (
            <div key={person.id || idx}>{formatBirthSummary(person)}</div>
          ))}
        </div>
      </section>

      {/* 01 · 덕질 메이트 유형 카드 */}
      <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            01 · 덕질 메이트 유형 카드
          </h2>
          <span className="rounded-full bg-[#F2EEBF] px-2.5 py-0.5 text-[11px] font-bold text-[#320C35]">
            {analyses.length}인 분석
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
                key={item.person.id || idx}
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
                      {item.person.name || `${idx + 1}번째 사람`}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full border border-[#320C35] ${
                        idx === 0 ? "bg-[#320C35]" : "bg-[#F2EEBF]"
                      }`}
                    />
                  </div>

                  <div className="mx-auto my-3.5 flex h-24 w-24 items-center justify-center rounded-full border border-[#320C35] bg-[#EFE9B8] text-xs font-extrabold text-[#320C35]">
                    {item.person.name?.slice(0, 2) || `TYPE ${idx + 1}`}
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

      {/* 02 · 서로의 궁합 (인원 수에 따라 단독 / 2인 / 다인 탭 자동 구성) */}
      {currentMatch && (
        <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#320C35]">
              02 · 서로의 궁합
            </h2>
            <span className="rounded-xl border border-[#320C35]/15 bg-[#FAFAFA] px-3 py-1 text-xs font-bold text-[#320C35]">
              {currentMatch.ganji}
            </span>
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
            <h3 className="text-sm font-extrabold leading-snug text-[#320C35]">
              {currentMatch.headline}
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-[#320C35]/80">
              {currentMatch.description}
            </p>
          </div>
        </section>
      )}

      {/* 03 · 덕질 능력치 데이터 대시보드 */}
      <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
        <h2 className="text-lg font-extrabold text-[#320C35]">
          03 · 덕질 능력치 데이터 대시보드
        </h2>
        <p className="mt-1 text-xs text-[#320C35]/65">
          이름 칩을 누르거나 차트 위에서 탭·드래그해 비교해 보세요.
        </p>

        {/* 인원별 이름 칩 */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          {analyses.map((item, idx) => {
            const active = idx === activeMemberIdx;
            return (
              <button
                key={item.person.id || idx}
                type="button"
                onClick={() => setActiveMemberIdx(idx)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#320C35] text-white"
                    : "bg-[#EFE9B8] text-[#320C35] hover:opacity-85"
                }`}
              >
                {item.person.name || `${idx + 1}번째 사람`}
              </button>
            );
          })}
        </div>

        {/* 오각형 레이더 차트 */}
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

        {/* 세부 능력치 아코디언 */}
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
                        {currentMember.person.name || "멤버"}:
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

      {/* 04 · 총평 */}
      {currentMatch && (
        <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-[#320C35]">
              04 · 총평 : {currentMatch.score}점
            </h2>
            <span className="rounded-full border border-[#320C35] bg-[#EFE9B8] px-3 py-1 text-xs font-extrabold text-[#320C35]">
              {currentMatch.badge}
            </span>
          </div>

          {/* 점수 슬라이더 바 */}
          <div className="mt-4">
            <div className="relative h-2 w-full rounded-full bg-[#EFE9B8]">
              <div
                className="h-2 rounded-full bg-[#EFE9B8]"
                style={{ width: `${currentMatch.score}%` }}
              />
              <span
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#320C35] bg-white"
                style={{ left: `${currentMatch.score}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-[#320C35]/50">
              <span>0</span>
              <span>100</span>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-[#320C35]/10 bg-[#FCFBF7] p-4 text-xs leading-relaxed text-[#320C35]/85">
            {currentMatch.description}
          </div>
        </section>
      )}

      {/* 05 · 주의할 점 */}
      {currentMatch && (
        <section className="rounded-3xl border border-[#320C35] bg-[#EFE9B8] p-5">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            05 · 주의할 점
          </h2>
          <p className="mt-2 text-xs font-bold leading-relaxed text-[#320C35]">
            {currentMatch.cautionTitle}
          </p>
          <div className="mt-3.5 rounded-2xl bg-[#F9F6E2] px-4 py-3 text-xs font-bold leading-relaxed text-[#320C35]">
            💡 {currentMatch.cautionTip}
          </div>
        </section>
      )}

      {/* 하단 액션 버튼 */}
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
          onClick={() => router.push("/")}
          className="rounded-2xl bg-[#260729] py-3.5 text-sm font-extrabold text-white transition hover:opacity-95 active:scale-[0.99]"
        >
          다시 입력하기 →
        </button>
      </div>
    </div>
  );
}