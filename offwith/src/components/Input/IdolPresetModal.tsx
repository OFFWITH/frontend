"use client";

import { useState } from "react";

export interface IdolPresetItem {
  id: number;
  name: string;
  groupName: string;
  gender: "FEMALE" | "MALE";
  birth_date: string;
  calendar_type: "SOLAR" | "LUNAR";
}

// UI 확인용 샘플 데이터 (나중에 DB API로 교체)
const SAMPLE_IDOLS: IdolPresetItem[] = [
  { id: 1, name: "원빈", groupName: "RIIZE", gender: "MALE", birth_date: "20020302", calendar_type: "SOLAR" },
  { id: 2, name: "성찬", groupName: "RIIZE", gender: "MALE", birth_date: "20010913", calendar_type: "SOLAR" },
  { id: 3, name: "소희", groupName: "RIIZE", gender: "MALE", birth_date: "20031121", calendar_type: "SOLAR" },
];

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

  if (!isOpen) return null;

  const filtered = SAMPLE_IDOLS.filter(
    (idol) =>
      idol.name.includes(keyword.trim()) ||
      idol.groupName.toLowerCase().includes(keyword.trim().toLowerCase())
  );

  const handleSelect = (idol: IdolPresetItem) => {
    onSelect(idol);
    setKeyword("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-5"
      onClick={onClose}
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
              검색하면 아이돌의 생년월일과 성별이 자동 입력돼요
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-sm text-[#320C35]/50 hover:text-[#320C35]"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        {/* 검색창 */}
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
            placeholder="검색 .."
            autoFocus
            className="w-full rounded-xl border border-[#320C35]/25 py-2.5 pl-10 pr-4 text-sm text-[#320C35] placeholder:text-[#320C35]/35 focus:border-[#320C35] focus:outline-none"
          />
        </div>

        {/* 결과 영역 */}
        <div className="mt-4 h-64 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-[#320C35]/40">
              검색 결과가 없어요
            </div>
          ) : (
            <ul className="space-y-2">
              {filtered.map((idol) => (
                <li key={idol.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(idol)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#320C35]/15 px-4 py-3 text-left transition hover:border-[#320C35] hover:bg-[#F2EEBF]/40"
                  >
                    <div>
                      <span className="text-sm font-bold text-[#320C35]">
                        {idol.name}
                      </span>
                      <span className="ml-2 text-xs text-[#320C35]/50">
                        {idol.groupName}
                      </span>
                    </div>
                    <span className="text-xs text-[#320C35]/60">
                      {idol.birth_date} · {idol.gender === "MALE" ? "남성" : "여성"}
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