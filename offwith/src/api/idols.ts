export interface ApiIdolItem {
  idol_id: number;
  name: string;
  group_name?: string | null;
  gender?: string | null;
  birth_date?: string | null;
  calendar_type?: string | null;
  birth_time?: string | null;
}

export interface SearchIdolsResponse {
  idols: ApiIdolItem[];
}

export interface IdolPresetItem {
  id: number;
  name: string;
  groupName: string;
  gender: "FEMALE" | "MALE";
  birth_date: string;
  calendar_type: "SOLAR" | "LUNAR";
  birth_time?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function normalizeGender(gender?: string | null): "FEMALE" | "MALE" {
  const upper = (gender ?? "").toUpperCase();
  return upper === "MALE" || upper === "M" ? "MALE" : "FEMALE";
}

function normalizeCalendar(calendar?: string | null): "SOLAR" | "LUNAR" {
  const upper = (calendar ?? "").toUpperCase();
  return upper === "LUNAR" ? "LUNAR" : "SOLAR";
}

export async function searchIdols(
  query: string,
  signal?: AbortSignal
): Promise<IdolPresetItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({ query: trimmed });
  const res = await fetch(`${API_BASE_URL}/api/idols/search?${params.toString()}`, {
    method: "GET",
    signal,
  });

  if (!res.ok) {
    throw new Error(`아이돌 검색에 실패했어요. (상태 코드: ${res.status})`);
  }

  const data = (await res.json()) as SearchIdolsResponse;
  const list = Array.isArray(data?.idols) ? data.idols : [];

  return list.map((item) => ({
    id: item.idol_id,
    name: item.name,
    groupName: item.group_name ?? "",
    gender: normalizeGender(item.gender),
    birth_date: (item.birth_date ?? "").replace(/\D/g, ""),
    calendar_type: normalizeCalendar(item.calendar_type),
    birth_time: item.birth_time ?? "",
  }));
}