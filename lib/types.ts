export type Competency = {
  name: string;
  score: number;
  feedback: string;
};

export type EssayAnalysis = {
  score: number;
  summary: string;
  transcription: string;
  competencies: Competency[];
  strengths: string[];
  corrections: string[];
  nextSteps: string[];
};

export type PromptSettings = {
  prompt: string;
  updatedAt: string;
};
