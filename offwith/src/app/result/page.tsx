"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PersonInput } from "@/components/Input/PersonFormCard";
import type {
  AnalysisMemberResponse,
  CreateAnalysisResponse,
  OverallCompatibility,
} from "@/types/analyses";

type StatKey = "tension" | "wallet" | "joojub" | "mental" | "info";
type ApiStatKey =
  | "offline_energy"
  | "spending_power"
  | "fan_expression"
  | "mental_defense"
  | "information_power";

interface ApiPairCompatibility {
  pair_id: number;
  member_ids: number[];
  description: string;
  badge: string;
}

interface ApiAnalysisResponse extends Omit<CreateAnalysisResponse, "compatibility"> {
  compatibility?: {
    pairs?: ApiPairCompatibility[];
    overall?: OverallCompatibility;
    stats?: Partial<Record<ApiStatKey, number>>;
    total_score?: number;
    summary?: string;
    total_badge?: string;
  } | null;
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

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://offwith-api.duckdns.org"
).replace(/\/+$/, "");

const STAT_META: {
  key: StatKey;
  apiKey: ApiStatKey;
  label: string;
  radarLabel: string;
}[] = [
  { key: "tension", apiKey: "offline_energy", label: "오프 텐션", radarLabel: "오프 텐션" },
  { key: "wallet", apiKey: "spending_power", label: "지갑 화력", radarLabel: "지갑 화력" },
  { key: "joojub", apiKey: "fan_expression", label: "주접 방식", radarLabel: "주접 방식" },
  { key: "mental", apiKey: "mental_defense", label: "멘탈 방어", radarLabel: "멘탈 방어" },
  { key: "info", apiKey: "information_power", label: "정보력", radarLabel: "티켓팅·정보력" },
];

const STAT_EMOJI: Record<StatKey, string> = {
  tension: "🔥",
  wallet: "💸",
  joojub: "💬",
  mental: "🛡️",
  info: "⚡",
};

const MEMBER_CHART_PALETTE = [
  {
    name: "보라색",
    chipBg: "bg-[#320C35] text-[#FAFAFA]",
    badgeBg: "bg-[#FAFAFA] text-[#320C35]",
    dotColor: "#320C35",
    fill: "#320C35",
    stroke: "#320C35",
  },
  {
    name: "노란색",
    chipBg: "bg-[#F2EEBF] text-[#320C35]",
    badgeBg: "bg-[#FAFAFA] text-[#320C35] border-[#F2EEBF]",
    dotColor: "#F2EEBF",
    fill: "#F2EEBF",
    stroke: "#F2EEBF",
  },
  {
    name: "핑크색",
    chipBg: "bg-[#C58F99] text-[#320C35]",
    badgeBg: "bg-[#FAFAFA] text-[#320C35] border-[#F472B6]",
    dotColor: "#C58F99",
    fill: "#C58F99",
    stroke: "#C58F99",
  },
  {
    name: "초록색",
    chipBg: "bg-[#87917A] text-[#fafafa] border-[#320C35]",
    badgeBg: "bg-[#FAFAFA] text-[#320C35] border-[#87917A]",
    dotColor: "#87917A",
    fill: "#87917A",
    stroke: "#87917A",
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

function formatCardDescLines(desc: string): string[] {
  const clean = desc.trim();
  if (!clean) return [];

  const words = clean.split(/\s+/);
  if (words.length <= 2) return [clean];

  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
}

function mapMemberFromApi(
  apiMember: AnalysisMemberResponse,
  person: PersonInput | undefined,
  index: number
): MemberAnalysis {
  const displayName = apiMember.name || person?.name || `${index + 1}번째 사람`;

  const stats: StatDetail[] = STAT_META.map((meta) => {
    const statItem = apiMember.stats?.[meta.apiKey];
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
  const overall = apiResult.overall ?? compat?.overall ?? null;

  if (
    apiResult.analysis_type === "individual" ||
    analyses.length === 1 ||
    !overall
  ) {
    return [];
  }

  const ganjiAll = analyses
    .map((m) => m.dayPillar)
    .filter((p): p is string => Boolean(p))
    .join(" · ");
  const cautionText = apiResult.caution ?? "";
  const tipText = apiResult.tip ?? "";

  const totalScore =
    typeof apiResult.total_score === "number"
      ? apiResult.total_score
      : typeof compat?.total_score === "number"
        ? compat.total_score
        : 0;
  const totalBadge = apiResult.total_badge ?? compat?.total_badge ?? "";

  const sections: MatchSectionData[] = [
    {
      id: "overall",
      label: analyses.length >= 3 ? `전체 (${analyses.length}인)` : "종합 궁합",
      ganji: ganjiAll,
      headline: overall.badge || totalBadge,
      description: overall.description || apiResult.summary || "",
      score: totalScore,
      badge: overall.badge || totalBadge,
      cautionTitle: cautionText,
      cautionTip: tipText,
    },
  ];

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

  return sections;
}

function ResultPageContent() {
  const searchParams = useSearchParams();
  const queryAnalysisId =
    searchParams.get("id") ?? searchParams.get("analysis_id") ?? "";

  const [membersInput, setMembersInput] = useState<PersonInput[]>([]);
  const [apiResult, setApiResult] = useState<ApiAnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const radarRef = useRef<SVGSVGElement | null>(null);

  const [comparedIndices, setComparedIndices] = useState<number[]>([0]);
  const [focusMemberIdx, setFocusMemberIdx] = useState(0);
  const [draggingMemberIdx, setDraggingMemberIdx] = useState<number | null>(null);
  const [isChartDragOver, setIsChartDragOver] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    const controller = new AbortController();

    async function loadResult() {
      setIsLoading(true);
      setErrorMessage(null);

      let cachedResult: ApiAnalysisResponse | null = null;
      try {
        const savedMembers = sessionStorage.getItem("offwith_members");
        if (savedMembers) {
          setMembersInput(JSON.parse(savedMembers) as PersonInput[]);
        }

        const savedResult = sessionStorage.getItem("offwith_analysis_result");
        if (savedResult) {
          cachedResult = JSON.parse(savedResult) as ApiAnalysisResponse;
        }
      } catch {
        // sessionStorage 파싱 실패 시 무시
      }

      const targetId = queryAnalysisId || cachedResult?.analysis_id || "";

      if (!targetId) {
        if (!cancelled) {
          setApiResult(cachedResult);
          setIsLoading(false);
        }
        return;
      }

      // URL에 id가 없는데 세션에 analysis_id가 있으면 주소창도 동기화
      if (!queryAnalysisId && cachedResult?.analysis_id) {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("id", cachedResult.analysis_id);
        window.history.replaceState(null, "", nextUrl.toString());
      }

      if (cachedResult && cachedResult.analysis_id === targetId) {
        setApiResult(cachedResult);
      }

      try {
        const res = await fetch(
          `${API_BASE_URL}/api/analyses/${encodeURIComponent(targetId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const freshData = (await res.json()) as ApiAnalysisResponse;
        if (cancelled) return;

        setApiResult(freshData);
        try {
          sessionStorage.setItem(
            "offwith_analysis_result",
            JSON.stringify(freshData)
          );
        } catch {
          // 용량 초과 등 무시
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;

        if (cachedResult && cachedResult.analysis_id === targetId) {
          setApiResult(cachedResult);
        } else {
          setErrorMessage("분석 결과를 불러오지 못했어요. 링크를 다시 확인해 주세요.");
          console.error("Failed to fetch analysis:", err);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadResult();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [queryAnalysisId]);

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
  }, [matches]);

  useEffect(() => {
    if (analyses.length > 0) {
      setComparedIndices([0]);
      setFocusMemberIdx(0);
    }
  }, [analyses.length]);

  const currentMember = analyses[focusMemberIdx] ?? analyses[0];
  const currentMatch =
    matches.find((item) => item.id === selectedMatchId) ?? matches[0];

  const isSoloResult = (apiResult?.member_count ?? analyses.length) === 1;

  const soloSummaryFallback = useMemo(() => {
    if (!isSoloResult || !currentMember) return "";
    const topStat = [...currentMember.stats].sort((a, b) => b.score - a.score)[0];
    if (topStat) {
      return `${currentMember.displayName}님은 '${currentMember.archetypeTitle}' 성향으로, ${topStat.label}(${topStat.score}점) 강점이 가장 돋보이는 단독 오프 타입이에요.`;
    }
    return `${currentMember.displayName}님은 '${currentMember.archetypeTitle}' 성향으로, 내 페이스대로 오프를 즐기기 좋은 타입이에요.`;
  }, [isSoloResult, currentMember]);

  const compatibilityStats = useMemo(() => {
    const isMulti = analyses.length >= 2;
    const rawStats = isMulti
      ? apiResult?.overall?.stats ?? apiResult?.compatibility?.stats
      : apiResult?.compatibility?.stats;
    if (!rawStats) return null;

    const mapped = STAT_META.map((meta) => {
      const raw = rawStats[meta.apiKey];
      const score =
        typeof raw === "number"
          ? raw
          : raw && typeof raw === "object" && typeof raw.score === "number"
            ? raw.score
            : null;
      return typeof score === "number" ? { ...meta, score } : null;
    }).filter(
      (item): item is (typeof STAT_META)[number] & { score: number } =>
        Boolean(item)
    );

    return mapped.length > 0 ? mapped : null;
  }, [analyses.length, apiResult]);

  const displayedStats = useMemo(() => {
    if (!currentMember) return [];

    if (compatibilityStats) {
      return compatibilityStats.map((item) => {
        const memberStat = currentMember.stats.find((s) => s.key === item.key);
        return {
          key: item.key,
          label: item.label,
          radarLabel: item.radarLabel,
          score: item.score,
          summary: memberStat?.summary ?? "",
        };
      });
    }

    return currentMember.stats;
  }, [compatibilityStats, currentMember]);

  const toggleStat = (key: StatKey) => {
    setExpandedStats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;

    const shareUrl = new URL(window.location.href);
    const idToShare = queryAnalysisId || apiResult?.analysis_id;
    if (idToShare) {
      shareUrl.searchParams.set("id", idToShare);
    }

    await navigator.clipboard.writeText(shareUrl.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadCanvasImage = (src?: string): Promise<HTMLImageElement | null> => {
  if (!src || typeof Image === "undefined") return Promise.resolve(null);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  };

  const handleOpenShareModal = async () => {
    if (typeof document === "undefined" || analyses.length === 0) return;

    const targetMembers = analyses.slice(0, 4);
    const count = targetMembers.length;
    const isSoloShare = count === 1;
    const isOddThree = count === 3;
    const isTwoRow = count >= 3;

    const loadedImages = await Promise.all(
      targetMembers.map((item) =>
        brokenImages[item.imageUrl ?? ""]
          ? Promise.resolve(null)
          : loadCanvasImage(item.imageUrl)
      )
    );

    const width = 960;
    const padX = 28;
    const sectionGap = 28;
    const logoHeaderH = 74;
    const cardPad = 36;
    const innerW = width - padX * 2 - cardPad * 2;
    const cardGap = 24;

    const cols = isSoloShare ? 1 : 2;
    const rows = isTwoRow ? 2 : 1;
    const baseCardW = isSoloShare ? 620 : (innerW - cardGap) / 2;
    const cardH = isSoloShare ? 760 : 660;

    const cardsSectionH = cardPad * 2 + rows * cardH + (rows - 1) * cardGap;

    const scoreNum =
      typeof apiResult?.total_score === "number"
        ? apiResult.total_score
        : typeof apiResult?.compatibility?.total_score === "number"
          ? apiResult.compatibility.total_score
          : currentMatch?.score ?? 0;
    const badgeLabel =
      apiResult?.total_badge ||
      apiResult?.compatibility?.total_badge ||
      currentMatch?.badge ||
      "";
    const summaryText = (
      apiResult?.summary ||
      apiResult?.compatibility?.summary ||
      currentMatch?.description ||
      ""
    )
      .replace(/\s+/g, " ")
      .trim();

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 총평 박스 텍스트 줄 수 미리 계산 (1인일 때 동적 높이)
const sInnerX = padX + 32;
    const sInnerW = width - sInnerX * 2;
    const soloTextFont = "500 32px Pretendard, -apple-system, sans-serif";
    const soloLineStep = 50;
    const soloBoxPadX = 44;
    const soloBoxPadY = 42;
    const summaryLines: string[] = [];

    if (isSoloShare && summaryText) {
      ctx.font = soloTextFont;
      const maxSummaryTextW = sInnerW - soloBoxPadX * 2;
      let line = "";
      for (const ch of summaryText) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxSummaryTextW && line) {
          summaryLines.push(line.trim());
          line = ch;
        } else {
          line = test;
        }
      }
      if (line.trim()) summaryLines.push(line.trim());
    }

    const soloSummaryBoxH =
      summaryLines.length > 0
        ? 156 + soloBoxPadY * 2 + (summaryLines.length - 1) * soloLineStep + 36 + 32
        : 220;
    const summarySectionH = isSoloShare ? soloSummaryBoxH : 250;

    const height =
      padX + logoHeaderH + 22 + cardsSectionH + sectionGap + summarySectionH + padX;

    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = "#FAFAFA";
    ctx.fillRect(0, 0, width, height);

    // --- 상단 OFFWITH 오프위드 로고 ---
    const logoCenterY = padX + logoHeaderH / 2;
    const pillW = 196;
    const pillH = 54;

    ctx.font = "800 42px Pretendard, -apple-system, sans-serif";
    const titleText = "오프위드";
    const titleW = ctx.measureText(titleText).width;
    const gapBetween = 22;
    const totalLogoW = pillW + gapBetween + titleW;
    const logoStartX = (width - totalLogoW) / 2;

    ctx.fillStyle = "#320C35";
    ctx.beginPath();
    ctx.roundRect(logoStartX, logoCenterY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();

    ctx.fillStyle = "#F2EEBF";
    ctx.font = "800 24px Pretendard, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OFFWITH", logoStartX + pillW / 2, logoCenterY + 1);

    ctx.fillStyle = "#320C35";
    ctx.textAlign = "left";
    ctx.font = "800 42px Pretendard, -apple-system, sans-serif";
    ctx.fillText(titleText, logoStartX + pillW + gapBetween, logoCenterY + 2);

    // --- 섹션 A: 유형 카드 박스 ---
    const cardsBoxY = padX + logoHeaderH + 22;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "rgba(50, 12, 53, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, cardsBoxY, width - padX * 2, cardsSectionH, 36);
    ctx.fill();
    ctx.stroke();

    targetMembers.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const isCenteredLastCard =
        isSoloShare || (isOddThree && idx === targetMembers.length - 1);

      const cardW = baseCardW;
      const startX = isCenteredLastCard
        ? padX + cardPad + (innerW - cardW) / 2
        : padX + cardPad + col * (baseCardW + cardGap);
      const startY = cardsBoxY + cardPad + row * (cardH + cardGap);

      ctx.fillStyle = isSoloShare || idx === 0 ? "#FCFBF7" : "#FFFFFF";
      ctx.strokeStyle = isSoloShare
        ? "rgba(50, 12, 53, 0.22)"
        : idx === 0
          ? "rgba(50, 12, 53, 0.65)"
          : "rgba(50, 12, 53, 0.22)";
      ctx.lineWidth = isSoloShare ? 2.5 : idx === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(startX, startY, cardW, cardH, 44);
      ctx.fill();
      ctx.stroke();

      // 이름 & 점
      ctx.fillStyle = "#320C35";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = isSoloShare
        ? "800 38px Pretendard, -apple-system, sans-serif"
        : "800 30px Pretendard, -apple-system, sans-serif";
      ctx.fillText(
        item.displayName,
        startX + (isSoloShare ? 44 : 28),
        startY + (isSoloShare ? 64 : 46)
      );

      ctx.fillStyle = idx === 0 ? "#260729" : "#EFE9B8";
      ctx.beginPath();
      ctx.arc(
        startX + cardW - (isSoloShare ? 52 : 36),
        startY + (isSoloShare ? 64 : 46),
        isSoloShare ? 16 : 13,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // 원형 이미지
      const circleR = isSoloShare ? 156 : 112;
      const circleX = startX + cardW / 2;
      const circleY = startY + (isSoloShare ? 276 : 212);
      const img = loadedImages[idx];

      ctx.save();
      ctx.beginPath();
      ctx.arc(circleX, circleY, circleR, 0, Math.PI * 2);
      ctx.fillStyle = "#FAFAFA";
      ctx.fill();
      ctx.clip();

      if (img) {
        const diameter = circleR * 2;
        const scale = Math.max(diameter / img.width, diameter / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.drawImage(
          img,
          circleX - drawW / 2,
          circleY - drawH / 2,
          drawW,
          drawH
        );
      } else {
        ctx.fillStyle = "#EFE9B8";
        ctx.fillRect(
          circleX - circleR,
          circleY - circleR,
          circleR * 2,
          circleR * 2
        );
        ctx.fillStyle = "#320C35";
        ctx.font = "800 26px Pretendard, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(item.displayName, circleX, circleY);
      }
      ctx.restore();

      ctx.strokeStyle = "#320C35";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(circleX, circleY, circleR, 0, Math.PI * 2);
      ctx.stroke();

      // 유형명
      const titleY = startY + (isSoloShare ? 492 : 376);
      ctx.fillStyle = "#320C35";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = isSoloShare
        ? "800 44px Pretendard, -apple-system, sans-serif"
        : "800 34px Pretendard, -apple-system, sans-serif";
      ctx.fillText(item.archetypeTitle, circleX, titleY);

      // 설명 (1인일 때 너비 제한 + 줄바꿈)
      ctx.fillStyle = "rgba(50, 12, 53, 0.75)";
      ctx.font = isSoloShare
        ? "500 24px Pretendard, -apple-system, sans-serif"
        : "500 22px Pretendard, -apple-system, sans-serif";
      const plainDesc = item.archetypeDesc.replace(/\s+/g, " ").trim();
      const maxDescW = isSoloShare ? 370 : cardW - 44;
      const descLines: string[] = [];
      let currentLine = "";

      for (const ch of plainDesc) {
        const testLine = currentLine + ch;
        if (ctx.measureText(testLine).width > maxDescW && currentLine) {
          descLines.push(currentLine.trim());
          currentLine = ch;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine.trim()) descLines.push(currentLine.trim());

      const lineStep = isSoloShare ? 34 : 28;
      const descStartY = titleY + (isSoloShare ? 62 : 52);
      descLines.forEach((line, lIdx) => {
        ctx.fillText(line, circleX, descStartY + lIdx * lineStep);
      });

      // 키워드 태그
      const tags = item.tags.slice(0, 3);
      if (tags.length > 0) {
        ctx.font = isSoloShare
          ? "600 22px Pretendard, -apple-system, sans-serif"
          : "600 20px Pretendard, -apple-system, sans-serif";
        const tagH = isSoloShare ? 48 : 42;
        const gapX = isSoloShare ? 16 : 20;
        const gapY = 18;

        const descBottomY =
          descLines.length > 0
            ? descStartY + (descLines.length - 1) * lineStep + 14
            : titleY + 26;
        const tagsBaseY = descBottomY + (isSoloShare ? 36 : 22) + tagH / 2;

        const drawTagRow = (rowTags: string[], yCenter: number) => {
          const widths = rowTags.map((t) => ctx.measureText(t).width + 38);
          const totalW =
            widths.reduce((a, b) => a + b, 0) + gapX * (rowTags.length - 1);
          let tx = circleX - totalW / 2;

          rowTags.forEach((tag, tIdx) => {
            const tw = widths[tIdx];
            ctx.fillStyle = "#FFFFFF";
            ctx.strokeStyle = "rgba(50, 12, 53, 0.16)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(tx, yCenter - tagH / 2, tw, tagH, tagH / 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "rgba(50, 12, 53, 0.85)";
            ctx.textAlign = "center";
            ctx.fillText(tag, tx + tw / 2, yCenter + 1);
            tx += tw + gapX;
          });
        };

        if (isSoloShare) {
          drawTagRow(tags, tagsBaseY);
        } else {
          drawTagRow(tags.slice(0, 2), tagsBaseY);
          if (tags.length > 2) {
            drawTagRow(tags.slice(2, 3), tagsBaseY + tagH + gapY);
          }
        }
      }
    });

    // --- 섹션 B: 총평 박스 ---
    const summaryBoxY = cardsBoxY + cardsSectionH + sectionGap;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "rgba(50, 12, 53, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, summaryBoxY, width - padX * 2, summarySectionH, 36);
    ctx.fill();
    ctx.stroke();

    const sTitleY = summaryBoxY + 74;

    ctx.fillStyle = "#320C35";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "800 44px Pretendard, -apple-system, sans-serif";
    ctx.fillText(
      isSoloShare ? "총평" : `총평 : ${scoreNum}점`,
      sInnerX,
      sTitleY
    );

    if (badgeLabel) {
      ctx.font = "800 28px Pretendard, -apple-system, sans-serif";
      const badgeW = Math.max(220, ctx.measureText(badgeLabel).width + 64);
      const badgeH = 68;
      const badgeX = width - sInnerX - badgeW;

      ctx.fillStyle = "#EFE9B8";
      ctx.strokeStyle = "#320C35";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(badgeX, sTitleY - badgeH / 2, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#320C35";
      ctx.textAlign = "center";
      ctx.fillText(badgeLabel, badgeX + badgeW / 2, sTitleY + 1);
    }

    if (isSoloShare) {
      if (summaryLines.length > 0) {
        const boxY = summaryBoxY + 142;
        const boxH =
          soloBoxPadY * 2 + (summaryLines.length - 1) * soloLineStep + 36;

        ctx.fillStyle = "#FCFBF7";
        ctx.strokeStyle = "rgba(50, 12, 53, 0.16)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(sInnerX, boxY, sInnerW, boxH, 36);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(50, 12, 53, 0.88)";
        ctx.font = soloTextFont;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        summaryLines.forEach((line, i) => {
          ctx.fillText(
            line,
            sInnerX + soloBoxPadX,
            boxY + soloBoxPadY + i * soloLineStep
          );
        });
        ctx.textBaseline = "middle";
      }
    } else {
      const barY = summaryBoxY + 158;
      const barH = 22;
      const clamped = Math.min(100, Math.max(0, scoreNum));
      const handleX = sInnerX + (sInnerW * clamped) / 100;

      ctx.fillStyle = "#FAF8EB";
      ctx.strokeStyle = "rgba(50, 12, 53, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sInnerX, barY, sInnerW, barH, barH / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#EFE9B8";
      ctx.beginPath();
      ctx.roundRect(sInnerX, barY, (sInnerW * clamped) / 100, barH, barH / 2);
      ctx.fill();

      ctx.fillStyle = "#320C35";
      ctx.strokeStyle = "#F2EEBF";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(handleX, barY + barH / 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(handleX, barY + barH / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(50, 12, 53, 0.5)";
      ctx.font = "500 24px Pretendard, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("0", sInnerX, barY + 56);
      ctx.textAlign = "right";
      ctx.fillText("100", sInnerX + sInnerW, barY + 56);
    }

    try {
      setShareImageUrl(canvas.toDataURL("image/png"));
    } catch {
      setShareImageUrl(null);
    }
  };

  const center = 130;
  const maxRadius = 78;

  const overlaidPolygons = useMemo(() => {
    return comparedIndices
      .filter((idx) => Boolean(analyses[idx]))
      .map((idx) => {
        const member = analyses[idx];
        const palette =
          MEMBER_CHART_PALETTE[idx % MEMBER_CHART_PALETTE.length];
        const points = member.stats
          .map((stat, i) => {
            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const r = (stat.score / 100) * maxRadius;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ");

        return {
          idx,
          displayName: member.displayName,
          points,
          palette,
        };
      });
  }, [analyses, comparedIndices]);

  const addMemberToChart = (idx: number) => {
    setFocusMemberIdx(idx);
    setComparedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
  };

  const handleChipClick = (idx: number) => {
    setFocusMemberIdx(idx);
    setComparedIndices((prev) => {
      if (prev.length > 1 && prev.includes(idx)) {
        const next = prev.filter((item) => item !== idx);
        if (focusMemberIdx === idx) {
          setFocusMemberIdx(next[next.length - 1] ?? 0);
        }
        return next;
      }
      return [idx];
    });
  };

  const handleRemoveCompared = (idx: number) => {
    setComparedIndices((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item !== idx);
      if (focusMemberIdx === idx) {
        setFocusMemberIdx(next[next.length - 1] ?? 0);
      }
      return next;
    });
  };

  const handleChipDragStart = (
    e: React.DragEvent<HTMLButtonElement>,
    idx: number
  ) => {
    setDraggingMemberIdx(idx);
    e.dataTransfer.setData("text/plain", String(idx));
    e.dataTransfer.effectAllowed = "copyMove";
  };

  const handleChipDragEnd = () => {
    setDraggingMemberIdx(null);
    setIsChartDragOver(false);
  };

  const handleChartDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isChartDragOver) {
      setIsChartDragOver(true);
    }
  };

  const handleChartDragLeave = () => {
    setIsChartDragOver(false);
  };

  const handleChartDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsChartDragOver(false);

    const rawIdx = e.dataTransfer.getData("text/plain");
    const parsedIdx = rawIdx !== "" ? Number(rawIdx) : draggingMemberIdx;

    if (
      parsedIdx !== null &&
      !Number.isNaN(parsedIdx) &&
      parsedIdx >= 0 &&
      parsedIdx < analyses.length
    ) {
      addMemberToChart(parsedIdx);
    }
    setDraggingMemberIdx(null);
  };

  if (isLoading && !currentMember) {
    return (
      <div className="rounded-3xl border border-[#320C35]/15 bg-white p-6 text-center text-sm font-bold text-[#320C35]">
        분석 결과를 불러오는 중이에요...
      </div>
    );
  }

  if (!currentMember) {
    return (
      <div className="rounded-3xl border border-[#320C35]/15 bg-white p-6 text-center text-sm font-bold text-[#320C35]">
        {errorMessage ?? "표시할 분석 결과가 없어요."}
      </div>
    );
  }

  const totalScoreDisplay =
    typeof apiResult?.total_score === "number"
      ? apiResult.total_score
      : typeof apiResult?.compatibility?.total_score === "number"
        ? apiResult.compatibility.total_score
        : currentMatch?.score ?? 0;

  const totalBadgeDisplay =
    apiResult?.total_badge ||
    apiResult?.compatibility?.total_badge ||
    currentMatch?.badge ||
    "";

  const totalSummaryDisplay =
    apiResult?.summary ||
    apiResult?.compatibility?.summary ||
    currentMatch?.description ||
    "";

    const soloCommentDisplay = isSoloResult
    ? totalSummaryDisplay || soloSummaryFallback
    : totalSummaryDisplay;
    
  const cautionTextDisplay = apiResult?.caution ?? currentMatch?.cautionTitle ?? "";
  const tipTextDisplay = apiResult?.tip ?? currentMatch?.cautionTip ?? "";

  const showMatchSection = Boolean(currentMatch);
  const dashboardNum = showMatchSection ? "03" : "02";
  const summaryNum = showMatchSection ? "04" : "03";
  const cautionNum = showMatchSection ? "05" : "04";

  return (
    <div className="space-y-5 pt-5 pb-8">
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
          className={
            analyses.length === 1
              ? "flex justify-center"
              : "grid grid-cols-2 gap-3"
          }
        >
          {analyses.map((item, idx) => {
            const isSolo = analyses.length === 1;
            const isCenteredThird = analyses.length === 3 && idx === 2;
            const isSelected = comparedIndices.includes(idx);
            const hasValidImage =
              Boolean(item.imageUrl) && !brokenImages[item.imageUrl!];

            const cardElement = (
              <div
                key={item.memberId}
                onClick={() => handleChipClick(idx)}
                className={`flex cursor-pointer flex-col justify-between rounded-[26px] border transition ${
                  isSolo
                    ? "w-full max-w-[330px] border-[#320C35]/12 bg-[#FCFBF7] px-5 py-5 shadow-[0_6px_20px_rgba(50,12,53,0.04)]"
                    : isCenteredThird
                      ? "w-[calc(50%-0.375rem)] border-[#320C35]/15 bg-white p-3.5 hover:border-[#320C35]/40"
                      : isSelected
                        ? "border-[#320C35] bg-[#FAFAFA] p-3.5"
                        : "border-[#320C35]/15 bg-white p-3.5 hover:border-[#320C35]/40"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-extrabold text-[#320C35] ${
                        isSolo ? "text-sm" : "text-xs"
                      }`}
                    >
                      {item.displayName}
                    </span>
                    <span
                      className={`rounded-full border border-[#320C35] ${
                        isSolo ? "h-3 w-3" : "h-2.5 w-2.5"
                      } ${idx === 0 ? "bg-[#320C35]" : "bg-[#F2EEBF]"}`}
                    />
                  </div>

                  <div
                    className={`mx-auto my-3.5 flex items-center justify-center overflow-hidden rounded-full border border-[#320C35] bg-[#FAFAFA] text-xs font-extrabold text-[#320C35] ${
                      isSolo ? "h-32 w-32 p-4" : "h-24 w-24 p-3"
                    }`}
                  >
                    {hasValidImage ? (
                      <img
                        src={item.imageUrl}
                        alt={item.archetypeTitle}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [item.imageUrl!]: true,
                          }))
                        }
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="px-2 text-center break-keep">
                        {item.displayName}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`text-center font-extrabold text-[#320C35] ${
                      isSolo ? "text-lg" : "text-sm"
                    }`}
                  >
                    {item.archetypeTitle}
                  </h3>
                  <p
                    className={`mx-auto mt-1.5 text-center font-medium leading-[1.35] text-[#320C35]/75 ${
                      isSolo ? "max-w-[240px] text-xs" : "text-[11px]"
                    }`}
                  >
                    {formatCardDescLines(item.archetypeDesc).map((line, lIdx) => (
                      <span key={lIdx} className="block">
                        {line}
                      </span>
                    ))}
                  </p>
                </div>

                <div
                  className={`mt-3.5 flex justify-center gap-1.5 ${
                    isSolo ? "flex-nowrap" : "flex-wrap"
                  }`}
                >
                  {item.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="shrink-0 rounded-full border border-[#320C35]/15 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#320C35]/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            );

            if (isCenteredThird) {
              return (
                <div
                  key={item.memberId}
                  className="col-span-2 flex justify-center"
                >
                  {cardElement}
                </div>
              );
            }

            return cardElement;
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
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            {dashboardNum} · 덕질 능력치 데이터 대시보드
          </h2>
          {comparedIndices.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setComparedIndices([0]);
                setFocusMemberIdx(0);
              }}
              className="rounded-full border border-[#320C35]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#320C35]/75 hover:bg-[#FAF9F6]"
            >
              1명만 보기
            </button>
          )}
        </div>

        <p className="mt-1 text-xs text-[#320C35]/65">
          이름 칩을 그래프 위로 끌어다 놓으면 색깔별로 겹쳐서 비교할 수 있어요.
        </p>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {analyses.map((item, idx) => {
            const palette =
              MEMBER_CHART_PALETTE[idx % MEMBER_CHART_PALETTE.length];
            const isOnChart = comparedIndices.includes(idx);
            const isDragging = draggingMemberIdx === idx;

            return (
              <button
                key={item.memberId}
                type="button"
                draggable
                onDragStart={(e) => handleChipDragStart(e, idx)}
                onDragEnd={handleChipDragEnd}
                onClick={() => handleChipClick(idx)}
                className={`inline-flex cursor-grab items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition active:cursor-grabbing ${
                  isOnChart
                    ? `${palette.chipBg} shadow-xs`
                    : "border-[#320C35]/15 bg-[#FAF9F6] text-[#320C35] hover:bg-[#F2EEBF]/40"
                } ${isDragging ? "scale-95 opacity-50" : ""}`}
              >
                <span>{item.displayName}</span>
              </button>
            );
          })}
        </div>

        <div
          onDragOver={handleChartDragOver}
          onDragLeave={handleChartDragLeave}
          onDrop={handleChartDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border px-3 py-3 transition ${
            isChartDragOver
              ? "border-dashed border-[#320C35] bg-[#EFE9B8]/40 ring-2 ring-[#320C35]/15"
              : "border-[#320C35]/10 bg-[#FCFBF7]"
          }`}
        >
          <div className="mb-1 flex flex-wrap items-center justify-center gap-1.5">
            {overlaidPolygons.map((poly) => (
              <span
                key={poly.idx}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${poly.palette.badgeBg}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: poly.palette.dotColor }}
                />
                <span>{poly.displayName}</span>
                {overlaidPolygons.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCompared(poly.idx)}
                    className="ml-0.5 text-[10px] opacity-70 hover:opacity-100"
                    aria-label={`${poly.displayName} 그래프 제거`}
                  >
                    ✕
                  </button>
                )}
              </span>
            ))}
          </div>

          {isChartDragOver && (
            <p className="mb-1 text-[11px] font-bold text-[#320C35]">
              여기에 놓으면 그래프가 겹쳐서 표시돼요!
            </p>
          )}

          <svg
            ref={radarRef}
            viewBox="0 0 260 250"
            className="w-full max-w-[260px] select-none"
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

            {overlaidPolygons.map((poly) => (
              <polygon
                key={poly.idx}
                points={poly.points}
                fill={poly.palette.fill}
                fillOpacity={overlaidPolygons.length > 1 ? 0.28 : 0.45}
                stroke={poly.palette.stroke}
                strokeWidth={2.2}
                className="transition-all duration-300"
              />
            ))}
          </svg>
        </div>

        <div className="mt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#320C35]">
              세부 능력치
            </h3>
          </div>

          <div className="space-y-2.5">
            {displayedStats.map((stat, statIdx) => {
              const isOpen = expandedStats[stat.key];
              const barColor = statIdx % 2 === 0 ? "#320C35" : "#6F5871";
              const comments = analyses
                .map((member, mIdx) => {
                  const memberStat = member.stats.find((s) => s.key === stat.key);
                  return {
                    memberId: member.memberId,
                    name: member.displayName,
                    summary: memberStat?.summary ?? "",
                    isYellow: mIdx % 2 === 0,
                  };
                })
                .filter((item) => Boolean(item.summary));

              return (
                <div
                  key={stat.key}
                  className="rounded-2xl border border-[#320C35]/12 bg-white px-4 py-3.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleStat(stat.key)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-[#320C35]">
                        {stat.label}
                      </span>
                      <span className="text-xs font-extrabold text-[#320C35]/75">
                        {stat.score}점
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#320C35]/55">
                      {isOpen ? "접기 ▴" : "자세히 보기 ▾"}
                    </span>
                  </button>

                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full border border-[#320C35]/10 bg-white">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${stat.score}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  {isOpen && comments.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {comments.map((c) => (
                        <div
                          key={c.memberId}
                          className={`flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed text-[#320C35] ${
                            c.isYellow
                              ? "bg-[#EFE9B8]/85"
                              : "border border-[#320C35]/10 bg-[#FCFBF7]"
                          }`}
                        >
                          <span className="shrink-0 font-extrabold">
                            {STAT_EMOJI[stat.key]} {c.name}:
                          </span>
                          <span className="font-medium text-[#320C35]/90">
                            {c.summary}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[#320C35]/15 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] font-extrabold tracking-tight text-[#320C35]">
            {isSoloResult
              ? `${summaryNum} · 총평`
              : `${summaryNum} · 총평 : ${totalScoreDisplay}점`}
          </h2>
          {totalBadgeDisplay && (
            <span className="rounded-full border-[1.5px] border-[#320C35] bg-[#EFE9B8] px-4 py-1.5 text-xs font-extrabold text-[#320C35]">
              {totalBadgeDisplay}
            </span>
          )}
        </div>

        {!isSoloResult && (
          <div className="mt-5">
            <div className="relative h-2.5 w-full overflow-visible rounded-full border border-[#320C35]/15 bg-[#FAF8EB]">
              <div
                className="h-full rounded-full bg-[#EFE9B8]"
                style={{
                  width: `${Math.min(100, Math.max(0, totalScoreDisplay))}%`,
                }}
              />
              <span
                className="absolute top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#F2EEBF] bg-[#320C35]"
                style={{
                  left: `${Math.min(100, Math.max(0, totalScoreDisplay))}%`,
                }}
              >
                <span className="h-2 w-2 rounded-full bg-white" />
              </span>
            </div>
            <div className="mt-2 flex justify-between text-xs font-medium text-[#320C35]/50">
              <span>0</span>
              <span>100</span>
            </div>
          </div>
        )}

        {soloCommentDisplay && (
          <div className="mt-3.5 rounded-2xl border border-[#320C35]/10 bg-[#FCFBF7] p-4 text-xs leading-relaxed text-[#320C35]/85">
            {soloCommentDisplay}
          </div>
        )}
      </section>

      {(cautionTextDisplay || tipTextDisplay) && (
        <section className="rounded-3xl border border-[#320C35] bg-[#EFE9B8] p-5">
          <h2 className="text-lg font-extrabold text-[#320C35]">
            {cautionNum} · 주의할 점
          </h2>
          {cautionTextDisplay && (
            <p className="mt-2 text-xs font-bold leading-relaxed text-[#320C35]">
              {cautionTextDisplay}
            </p>
          )}
          {tipTextDisplay && (
            <div className="mt-3.5 rounded-2xl bg-[#F9F6E2] px-4 py-3 text-xs font-bold leading-relaxed text-[#320C35]">
              💡 {tipTextDisplay}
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

export default function ResultPage() {
  return (
    <Suspense
      fallback={
        <div className="mt-5 rounded-2xl border border-[#320C35]/15 bg-white px-4 py-3 text-center text-xs font-bold text-[#320C35]">
          분석 결과를 불러오는 중이에요...
        </div>
      }
    >
      <ResultPageContent />
    </Suspense>
  );
}