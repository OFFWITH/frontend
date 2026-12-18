"use client";

import { useEffect, useState } from "react";
import { searchIdols, type IdolPresetItem } from "@/api/idols";

export type { IdolPresetItem };

interface IdolPresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (preset: IdolPresetItem) => void;
}

export default function IdolPresetModal({
  isOpen,
  onClose,
  onSelect,
}: IdolPresetModalProps) {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<IdolPresetItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const trimmed = keyword.trim();
    if (trimmed.length < 1) {
      setResults([]);
      setErrorMsg(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const list = await searchIdols(trimmed, controller.signal);
        setResults(list);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setErrorMsg(
          err instanceof Error ? err.message : "검색 중 오류가 발생했어요."
        );
        setResults([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [keyword, isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setKeyword("");
    setResults([]);
    setErrorMsg(null);
    onClose();
  };

  const handleSelect = (idol: IdolPresetItem) => {
    onSelect(idol);
    setKeyword("");
    setResults([]);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-5"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[390px] rounded-3xl border border-[#320C35] bg-[#FAFAFA] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-[#320C35]">
              아이돌 프리셋 불러오기
            </h2>
            <p className="mt-1 text-xs text-[#320C35]/60">
              한 글자 이상 입력하면 DB·위키데이터 기준으로 자동 검색돼요
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-sm text-[#320C35]/50 hover:text-[#320C35]"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        <div className="relative mt-4">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#320C35]/40"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="이름 또는 그룹 검색 .."
            autoFocus
            className="w-full rounded-xl border border-[#320C35]/25 bg-white py-2.5 pl-10 pr-4 text-sm text-[#320C35] placeholder:text-[#320C35]/35 focus:border-[#320C35] focus:outline-none"
          />
        </div>

        <div className="mt-4 h-64 overflow-y-auto">
          {keyword.trim().length < 1 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#320C35]/45">
              한 글자 이상 입력해 주세요
            </div>
          ) : isLoading ? (
            <div className="flex h-full items-center justify-center text-xs font-semibold text-[#320C35]/60">
              검색 중...
            </div>
          ) : errorMsg ? (
            <div className="flex h-full items-center justify-center px-3 text-center text-xs font-semibold text-red-600">
              {errorMsg}
            </div>
          ) : results.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#320C35]/40">
              검색 결과가 없어요
            </div>
          ) : (
            <ul className="space-y-2">
              {results.map((idol) => (
                <li key={idol.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(idol)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#320C35]/15 bg-white px-4 py-3 text-left transition hover:border-[#320C35] hover:bg-[#F2EEBF]/40"
                  >
                    <div>
                      <span className="text-sm font-bold text-[#320C35]">
                        {idol.name}
                      </span>
                      {idol.groupName && (
                        <span className="ml-2 text-xs text-[#320C35]/55">
                          {idol.groupName}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#320C35]/60">
                      {idol.birth_date || "생일 미상"} ·{" "}
                      {idol.gender === "MALE" ? "남성" : "여성"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}