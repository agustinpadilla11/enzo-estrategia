
export interface UserProfile {
  niche: string;
  targetAudience: string;
  sellingGoal: string;
}

export enum ContentType {
  VIRAL = 'viral',
  CONFIANZA = 'confianza',
  AUTORIDAD = 'autoridad',
  VENTA_SIN_VENTAR = 'vender sin vender',
  HISTORIAS_DIA = 'historias del dia'
}

export interface ContentIdea {
  title: string;
  hook: string;
  storytellingAngle: string;
  detailedScript: string;
  cta: string;
  visualSuggestion: string;
  platformReasoning: string;
}

export interface StoryItem {
  number: number;
  objective: string;
  visual: string;
  script: string;
  interaction: string;
}

export interface StorySequence {
  theme: string;
  stories: StoryItem[];
}

export interface ChatMessage {
  id: string;
  sender: 'enzo' | 'user';
  text: string;
  ideas?: ContentIdea[];
  stories?: StorySequence;
  timestamp: number;
}
