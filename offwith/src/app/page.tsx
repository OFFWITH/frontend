"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PersonFormCard, {
  type PersonInput,
} from "@/components/Input/PersonFormCard";
import IdolPresetModal, {
  type IdolPresetItem,
} from "@/components/Input/IdolPresetModal";

const createEmptyPerson = (index: number): PersonInput => ({
  id: `person-${index + 1}`,
  name: "",
  gender: "FEMALE",
  birthDate: "",
  calendarType: "SOLAR",
  birthTime: "",
  isTimeUnknown: false,
});

export default function InputPage() {
  const router = useRouter();
  const [members, setMembers] = useState<PersonInput[]>([
    createEmptyPerson(0),
    createEmptyPerson(1),
  ]);
  const [presetTargetId, setPresetTargetId] = useState<string | null>(null);

  const handleChangeMember = (id: string, patch: Partial<PersonInput>) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const handleAddMember = () => {
    if (members.length >= 4) return;
    setMembers((prev) => [...prev, createEmptyPerson(prev.length)]);
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSelectPreset = (preset: IdolPresetItem) => {
    if (!presetTargetId) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === presetTargetId
          ? {
              ...m,
              name: preset.name,
              gender: preset.gender,
              birthDate: preset.birthDate,
              calendarType: preset.calendarType,
              birthTime: "",
              isTimeUnknown: true,
            }
          : m
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      sessionStorage.setItem("offwith_members", JSON.stringify(members));
    }
    router.push("/result");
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
        disabled={isMaxMembers}
        className={`mt-4 w-full rounded-2xl border py-3.5 text-xs font-bold transition ${
          isMaxMembers
            ? "cursor-not-allowed border-[#320C35]/15 bg-[#FAFAFA] text-[#320C35]/40"
            : "border-[#320C35]/30 bg-[#FAFAFA] text-[#320C35] hover:bg-[#F2EEBF]/40 active:scale-[0.99]"
        }`}
      >
        {isMaxMembers
          ? "최대 4명까지 입력할 수 있어요"
          : "+ 사람 추가하기 (최대 4명)"}
      </button>

      {/* 하단 CTA 버튼 */}
      <button
        type="submit"
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#320C35] py-4 text-base font-extrabold text-[#FAFAFA] shadow-sm transition active:scale-[0.99]"
      >
        <span>우리 오프 궁합 확인하기</span>
        <span>→</span>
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