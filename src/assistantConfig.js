import { DEFAULT_BREATHING, normalizeBreathing } from './breathing'

export const DEFAULT_ASSISTANT = {
  key: 'assistant',
  name: '小周',
  image: '',
  characterVisible: true,
  activeProjectId: '',
  dynamicDialogue: true,
  ...DEFAULT_BREATHING,
  customLines: [
    '有想法先記下來，不要放在腦袋裡。',
  ],
}

export function normalizeAssistant(saved) {
  return {
    ...DEFAULT_ASSISTANT,
    ...(saved || {}),
    ...normalizeBreathing(saved),
    characterVisible: saved?.characterVisible !== false,
    customLines: Array.isArray(saved?.customLines)
      ? saved.customLines
      : DEFAULT_ASSISTANT.customLines,
  }
}
