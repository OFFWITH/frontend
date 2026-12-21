export type ApiGender = "male" | "female";
export type ApiCalendarType = "solar" | "lunar";

export interface AnalysisMemberPayload {
  name: string;
  gender: ApiGender;
  birth_date: string;
  calendar_type: ApiCalendarType;
  birth_time: string | null;
}

export interface CreateAnalysisPayload {
  members: AnalysisMemberPayload[];
}

export interface StatScoreItem {
  score: number;
  description: string;
}

export interface AnalysisCharacterInfo {
  character_id: number;
  name: string;
  description: string;
  keywords: string[];
  image_url?: string;
}

export interface AnalysisStats {
  offline_energy?: StatScoreItem;
  spending_power?: StatScoreItem;
  fan_expression?: StatScoreItem;
  mental_defense?: StatScoreItem;
  information_power?: StatScoreItem;
  [key: string]: StatScoreItem | undefined;
}

export interface AnalysisMemberResponse {
  member_id: number;
  name: string;
  day_pillar?: string;
  character: AnalysisCharacterInfo;
  stats: AnalysisStats;
}

export type OverallStatValue = number | { score: number; description?: string };

export interface OverallCompatibility {
  description: string;
  badge: string;
  stats?: Partial<Record<
    | "offline_energy"
    | "spending_power"
    | "fan_expression"
    | "mental_defense"
    | "information_power",
    OverallStatValue
  >>;
}

export interface CreateAnalysisResponse {
  analysis_id: string;
  analysis_type: "individual" | "pair" | "group" | string;
  member_count: number;
  members: AnalysisMemberResponse[];
  overall?: OverallCompatibility | null;
  total_score?: number;
  summary?: string;
  total_badge?: string;
  compatibility?: unknown | null;
  caution?: string | null;
  tip?: string | null;
}