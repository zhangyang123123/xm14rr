export type LanguageType =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'css'
  | 'html'
  | 'sql'
  | 'shell'
  | 'other';

export interface Snippet {
  id: string;
  title: string;
  description: string;
  language: LanguageType;
  code: string;
  tags: string[];
  favorite: boolean;
  createdAt: number;
}

export interface LanguageInfo {
  value: LanguageType;
  label: string;
  icon: string;
  color: string;
}
