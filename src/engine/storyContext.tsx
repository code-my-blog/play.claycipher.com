import type { ReactNode } from 'react';
import { StoryContext } from './storyHooks';

export function StoryProvider({ storyOn, children }: { storyOn: boolean; children: ReactNode }) {
  return <StoryContext.Provider value={storyOn}>{children}</StoryContext.Provider>;
}
