export type TrackId = 'chapters' | 'bugs' | 'projects';
export type Difficulty = 'easy' | 'medium' | 'hard';

interface CatalogEntry {
  /** Used in URLs and saved progress, so it must never change once published. */
  id: string;
  title: string;
  summary: string;
  topics: string[];
}

export interface Chapter extends CatalogEntry {
  number: number;
}

export interface ChapterPart {
  title: string;
  chapters: Chapter[];
}

export interface Bug extends CatalogEntry {
  number: number;
  difficulty: Difficulty;
  /** Time budget, in minutes. */
  minutes: number;
}

export interface ProjectStep {
  id: string;
  title: string;
}

export interface Project extends CatalogEntry {
  steps: ProjectStep[];
}

/** One thing to solve: a chapter, a bug or a single project step. */
export interface Exercise {
  id: string;
  title: string;
  track: TrackId;
  /** Where it sits, such as "Chapter 3" or "Checkout · Step 2 of 3". */
  position: string;
  /** One sentence, used as the page description. */
  summary: string;
  topics: string[];
  /** Bugs only. */
  difficulty?: Difficulty;
  /** Bugs only: the time budget in minutes. */
  minutes?: number;
}
