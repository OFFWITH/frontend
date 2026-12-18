"use client";

export interface PersonInput {
  id: string;
  name: string;
  gender: "FEMALE" | "MALE";
  birth_date: string;
  calendar_type: "SOLAR" | "LUNAR";
  birth_time: string;
  isTimeUnknown: boolean;
}

interface PersonFormCardProps {
  index: number; // 0: 첫 번째 사람 (나), 1: 두 번째 사람 ...
  person: PersonInput;
  onChange: (id: string, patch: Partial<PersonInput>) => void;
  onRemove?: (id: string) => void;
  onOpenPreset?: (id: string) => void;
}

const ORDER_LABELS = [
  "첫 번째 사람 (나)",
  "두 번째 사람",
  "세 번째 사람",
  "네 번째 사람",
];

export default function PersonFormCard({
  index,
  person,
  onChange,
  onRemove,
  onOpenPreset,
}: PersonFormCardProps) {
  const isMe = index === 0;

  return (
    <section className="rounded-3xl border border-[#320C35]/25 bg-white p-5">
      {/* 카드 상단 타이틀 & 아이돌 프리셋 버튼 */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full border border-[#320C35] ${
              isMe ? "bg-[#320C35]" : "bg-[#F2EEBF]"
            }`}
          />
          <h2 className="text-[15px] font-bold text-[#320C35]">
            {ORDER_LABELS[index] ?? `${index + 1}번째 사람`}
          </h2>
        </div>

        {!isMe && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenPreset?.(person.id)}
              className="inline-flex items-center gap-1 rounded-full border border-[#320C35] bg-[#F2EEBF] px-3 py-1 text-xs font-bold text-[#320C35] transition active:scale-95"
            >
              <span>🏷️</span>
              <span>아이돌 프리셋</span>
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(person.id)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs text-[#320C35]/50 hover:bg-[#320C35]/5 hover:text-[#320C35]"
                aria-label="삭제"
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* 1행: 이름 & 성별 */}
      <div className="grid grid-cols-[1fr_132px] gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#320C35]/70">
            이름
          </label>
          <input
            type="text"
            value={person.name}
            onChange={(e) => onChange(person.id, { name: e.target.value })}
            placeholder={isMe ? "홍길동" : "이름 입력"}
            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#320C35] placeholder:text-[#320C35]/30 focus:border-[#320C35] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#320C35]/70">
            성별
          </label>
          <div className="grid grid-cols-2 rounded-xl border border-[#EAE6DF] bg-[#FAF9F6] p-1">
            {(["FEMALE", "MALE"] as const).map((g) => {
              const active = person.gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange(person.id, { gender: g })}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#320C35] text-[#FAFAFA]"
                      : "text-[#320C35]/70 hover:text-[#320C35]"
                  }`}
                >
                  {g === "FEMALE" ? "여성" : "남성"}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2행: 생년월일 (8자리) & 양력/음력 */}
      <div className="mt-3.5 grid grid-cols-[1fr_132px] gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#320C35]/70">
            생년월일 (8자리)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={8}
            value={person.birth_date}
            onChange={(e) =>
              onChange(person.id, {
                birth_date: e.target.value.replace(/\D/g, ""),
              })
            }
            placeholder="YYYYMMDD"
            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#320C35] placeholder:text-[#320C35]/30 focus:border-[#320C35] focus:bg-[#FAFAFA] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#320C35]/70">
            양력/음력
          </label>
          <div className="grid grid-cols-2 rounded-xl border border-[#EAE6DF] bg-[#FAF9F6] p-1">
            {(["SOLAR", "LUNAR"] as const).map((cal) => {
              const active = person.calendar_type === cal;
              return (
                <button
                  key={cal}
                  type="button"
                  onClick={() => onChange(person.id, { calendar_type: cal })}
                  className={`rounded-lg py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#320C35] text-[#FAFAFA]"
                      : "text-[#320C35]/70 hover:text-[#320C35]"
                  }`}
                >
                  {cal === "SOLAR" ? "양력" : "음력"}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3행: 태어난 시간 & 태어난 시 모름 */}
      <div className="mt-3.5">
        <label className="mb-1.5 block text-xs font-medium text-[#320C35]/70">
          태어난 시간
        </label>
        <div className="flex items-center gap-3">
          <input
            type="text"
            disabled={person.isTimeUnknown}
            value={person.isTimeUnknown ? "" : person.birth_time}
            onChange={(e) => onChange(person.id, { birth_time: e.target.value })}
            placeholder={person.isTimeUnknown ? "시각 모름" : "HH:MM"}
            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-medium text-[#320C35] placeholder:text-[#320C35]/30 focus:border-[#320C35] focus:bg-[#FAFAFA] focus:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
          />

          <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#320C35]">
            <input
              type="checkbox"
              value={person.birth_date ?? ""}
              checked={person.isTimeUnknown}
              onChange={(e) =>
                onChange(person.id, {
                  isTimeUnknown: e.target.checked,
                  birth_time: e.target.checked ? "" : person.birth_time,
                })
              }
              className="peer sr-only"
            />
            <span className="flex h-4 w-4 items-center justify-center rounded-md border border-[#320C35] bg-white transition peer-checked:bg-[#320C35]">
              {person.isTimeUnknown && (
                <svg
                  className="h-3 w-3 text-[#F2EEBF]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </span>
            <span>태어난 시 모름</span>
          </label>
        </div>
      </div>
    </section>
  );
}