/** archive = 2006–2026, réel et sourcé ; future = 2027–2046, fiction assumée. */
export type Era = 'archive' | 'future';

export type RoomId =
  | 'sante-vivant'
  | 'climat-energie'
  | 'espace'
  | 'numerique-ia'
  | 'societe-inclusion'
  | 'cabinet-curiosites';

export type Audience = 'tous' | 'enfants' | 'experts';

/** Source en https uniquement. */
export interface Source {
  label: string;
  url: string;
}

export interface ExhibitQuiz {
  question: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
}

export interface Exhibit {
  id: string;
  title: string;
  year: number;
  era: Era;
  roomId: RoomId;
  /** ≤ 280 caractères. */
  summary: string;
  /** 600–1200 caractères (le cartel long). */
  story: string;
  /** Version FALC : phrases courtes, mots simples. */
  easyRead: string;
  /** Pourquoi ça compte. */
  impact: string;
  /** Personnes ou collectifs (réels seulement pour l'ère archive). */
  people: string[];
  tags: string[];
  /** « Hasard heureux ». */
  happyAccident?: boolean;
  /** Au moins une si era === 'archive'. */
  sources: Source[];
  /** motif = clé de l'illustration SVG générative. */
  image: { alt: string; motif: string };
  quiz?: ExhibitQuiz;
}

export interface Room {
  id: RoomId;
  title: string;
  subtitle: string;
  description: string;
  accent: string;
  icon: string;
}

export interface Tour {
  id: string;
  title: string;
  description: string;
  exhibitIds: string[];
  durationMinutes: number;
  audience: Audience;
}

export interface Exhibition {
  id: string;
  title: string;
  kind: 'permanent' | 'temporary' | 'curiosity';
  description: string;
  exhibitIds: string[];
}

export interface BluffCard {
  id: string;
  title: string;
  year: number;
  claim: string;
  debunk: string;
  relatedExhibitId?: string;
}

export interface VisitorProfile {
  /** tag → poids. */
  interests: Record<string, number>;
  visited: string[];
  audience: Audience;
  needs: { easyRead: boolean; audio: boolean; reducedMotion: boolean };
}

export interface ExhibitQuery {
  text?: string;
  roomId?: RoomId;
  era?: Era;
  yearFrom?: number;
  yearTo?: number;
}

export interface TimelineEntry {
  year: number;
  era: Era;
  exhibitIds: string[];
}
