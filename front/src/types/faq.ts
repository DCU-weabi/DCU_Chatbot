export interface FaqCategory {
  id: string;
  title: string;
}

export interface SelectedFaqCategory {
  id: string;
  title: string;
}

export interface FaqItemType {
  id: string;
  question: string;
  answer: string;
  link?: string | null;
}
