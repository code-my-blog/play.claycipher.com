const EXAM_LABEL_PATTERN =
  /\b(?:ts\s+)?(?:nta\s+)?(?:singapore-cambridge\s+)?(?:eamcet|jee main|jee advanced|jee|iit|neet|sat|act|ap|gcse|a-level|psle|o-level|gaokao|common test(?: for university admissions)?)\b[:\s-]*/gi;

/** Same sentence after dropping exam labels and swapping only numbers is one question. */
export function distinctExamPromptKey(prompt: string | undefined): string {
  if (!prompt) return '';
  return prompt
    .toLowerCase()
    .replace(EXAM_LABEL_PATTERN, '')
    .replace(/\b(?:item|set|unit check)\s*\d+\s*:/gi, '')
    .replace(/\d+(?:\.\d+)?/g, '#')
    .replace(/[^a-z#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const EXAM_DISTINCT_FLOOR = 1000;

export function countDistinctExamPrompts(prompts: Array<string | undefined>): number {
  const keys = new Set<string>();
  for (const prompt of prompts) {
    const key = distinctExamPromptKey(prompt);
    if (key) keys.add(key);
  }
  return keys.size;
}
