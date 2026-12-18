import type { PersonInput } from "@/components/Input/PersonFormCard";
import type {
  AnalysisMemberPayload,
  CreateAnalysisResponse,
} from "@/types/analyses";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function formatBirthTimeForApi(person: PersonInput): string | null {
  if (person.isTimeUnknown) return null;

  const trimmed = (person.birth_time ?? "").trim();
  if (HHMM_REGEX.test(trimmed)) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 4) {
    const candidate = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
    if (HHMM_REGEX.test(candidate)) {
      return candidate;
    }
  }

  return null;
}

export function mapPersonToPayload(person: PersonInput): AnalysisMemberPayload {
  const rawBirth =
    person.birth_date ??
    (person as PersonInput & { birthDate?: string }).birthDate ??
    "";

  return {
    name: (person.name ?? "").trim(),
    gender: person.gender === "MALE" ? "male" : "female",
    birth_date: String(rawBirth).replace(/\D/g, ""),
    calendar_type: person.calendar_type === "LUNAR" ? "lunar" : "solar",
    birth_time: formatBirthTimeForApi(person),
  };
}

export async function requestAnalyses(
  members: PersonInput[]
): Promise<CreateAnalysisResponse> {
  const payload = {
    members: members.map(mapPersonToPayload),
  };

  const res = await fetch(`${API_BASE_URL}/api/analyses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(
      errorText || `분석 요청에 실패했어요. (상태 코드: ${res.status})`
    );
  }

  return res.json();
}