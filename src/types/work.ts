export type WorkStatus = "planned" | "in_progress" | "paused" | "completed";

export type WorkType =
  | "book"
  | "manga"
  | "movie"
  | "series"
  | "anime"
  | "game"
  | "other";

export type Work = {
  id: string;
  title: string;
  type: WorkType;
  status: WorkStatus;
  description: string;
  progress: string;
  imageUri: string;
  isFavorite?: boolean;
  createdAt: string;
  updatedAt: string;
};