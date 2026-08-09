export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export type NoteDraft = Pick<Note, 'title' | 'content' | 'tags'>;

export type ThemeMode = 'light' | 'dark';
