export type TypeCode = 'AX' | 'AY' | 'BX' | 'BY'
export type Question = { axis: 1 | 2; text: string; left: string; right: string }
export type Perfume = { code: TypeCode; name: string; koreanName: string; artist?: string; artistLabel?: string; family: string; notes: string[]; description: string; image: string }

declare global {
  interface Window {
    fragranceQuizContent: {
      copy: {
        intro: Record<string, string>
        question: { eyebrow: string; numberLabel: string; total: number; neutral: string; previous: string; next: string; showResults: string; scaleAriaLabel: string; stepAriaLabel: string }
        result: { eyebrow: string; titleLine1: string; titleEmphasis: string; descriptionLine1: string; descriptionLine2: string; spectrumTitle: string; axisSummary: string; restart: string; returnNotice: string; returnAfterSeconds: number; timerAriaLabel: string; typeLabel: string }
        fragrance: { matchLabel: string; brandLabel: string; noteLabels: string[]; imageAlt: string }
        questions: Question[]
      }
      perfumes: Record<TypeCode, Perfume>
    }
  }
}
