"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PersonFormCard, {
  type PersonInput,
} from "@/components/Input/PersonFormCard";
import IdolPresetModal, {
  type IdolPresetItem,
} from "@/components/Input/IdolPresetModal";
import { requestAnalyses } from "@/api/analyses";

const createEmptyPerson = (id: string): PersonInput => ({
  id,
  name: "",
  gender: "FEMALE",
  birth_date: "",
  calendar_type: "SOLAR",
  birth_time: "",
  isTimeUnknown: false,
});

export default function InputPage() {
  const router = useRouter();
  const [members, setMembers] = useState<PersonInput[]>([
    createEmptyPerson("person-1"),
  ]);
  const [presetTargetId, setPresetTargetId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChangeMember = (id: string, patch: Partial<PersonInput>) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const handleAddMember = () => {
    if (members.length >= 4) return;
    setMembers((prev) => [...prev, createEmptyPerson(`person-${Date.now()}`)]);
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSelectPreset = (preset: IdolPresetItem) => {
    if (!presetTargetId) return;
    const hasTime = Boolean(preset.birth_time && preset.birth_time.trim());
    setMembers((prev) =>
      prev.map((m) =>
        m.id === presetTargetId
          ? {
              ...m,
              name: preset.name,
              gender: preset.gender,
              birth_date: preset.birth_date,
              calendar_type: preset.calendar_type,
              birth_time: hasTime ? preset.birth_time! : "",
              isTimeUnknown: !hasTime,
            }
          : m
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const data = await requestAnalyses(members);

      if (typeof window !== "undefined") {
        sessionStorage.setItem("offwith_members", JSON.stringify(members));
        sessionStorage.setItem("offwith_analysis_result", JSON.stringify(data));
      }

      const analysisId = data?.analysis_id;
      router.push(
        analysisId
          ? `/result?id=${encodeURIComponent(analysisId)}`
          : "/result"
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "사주 분석 중 문제가 발생했어요. 다시 시도해 주세요."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isMaxMembers = members.length >= 4;

  return (
    <form onSubmit={handleSubmit} className="pt-7">
      {/* 상단 타이틀 영역 */}
      <div className="mb-6">
        <h1 className="text-[26px] font-extrabold tracking-tight text-[#320C35]">
          우리 오프 같이 뛰어도 될까?
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#320C35]/60">
          사주로 미리 알아보는 우리의 덕질 궁합
        </p>
      </div>

      {/* 사람 입력 카드 리스트 */}
      <div className="space-y-4">
        {members.map((person, idx) => (
          <PersonFormCard
            key={person.id}
            index={idx}
            person={person}
            onChange={handleChangeMember}
            onRemove={idx > 0 ? handleRemoveMember : undefined}
            onOpenPreset={(id) => setPresetTargetId(id)}
          />
        ))}
      </div>

      {/* 인원 추가 버튼 */}
      <button
        type="button"
        onClick={handleAddMember}
        disabled={isMaxMembers || isSubmitting}
        className={`mt-4 w-full rounded-2xl border py-3.5 text-xs font-bold transition ${
          isMaxMembers || isSubmitting
            ? "cursor-not-allowed border-[#320C35]/15 bg-[#FAFAFA] text-[#320C35]/40"
            : "border-[#320C35]/30 bg-[#FAFAFA] text-[#320C35] hover:bg-[#F2EEBF]/40 active:scale-[0.99]"
        }`}
      >
        {isMaxMembers
          ? "최대 4명까지 입력할 수 있어요"
          : "+ 사람 추가하기 (최대 4명)"}
      </button>

      {/* API 에러 안내 */}
      {errorMessage && (
        <p className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
          {errorMessage}
        </p>
      )}

      {/* 하단 CTA 버튼 */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#320C35] py-4 text-base font-extrabold text-[#FAFAFA] shadow-sm transition active:scale-[0.99] disabled:opacity-60"
      >
        <span>{isSubmitting ? "사주 분석 중..." : "우리 오프 궁합 확인하기"}</span>
        {!isSubmitting && <span>→</span>}
      </button>

      {/* 아이돌 프리셋 모달 */}
      <IdolPresetModal
        isOpen={presetTargetId !== null}
        onClose={() => setPresetTargetId(null)}
        onSelect={handleSelectPreset}
      />
    </form>
  );
}