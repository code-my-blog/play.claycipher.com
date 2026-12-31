import { createContext, useContext, useState } from 'react';

export const StoryContext = createContext(true);

export function useStoryOn(): boolean {
  return useContext(StoryContext);
}

export function useMissionGate(resetKey: string): { showMission: boolean; startSet: () => void } {
  const storyOn = useStoryOn();
  const [gate, setGate] = useState({ key: resetKey, briefing: true });
  if (gate.key !== resetKey) {
    setGate({ key: resetKey, briefing: true });
  }
  const briefing = gate.key === resetKey ? gate.briefing : true;
  return {
    showMission: storyOn && briefing,
    startSet: () => setGate({ key: resetKey, briefing: false }),
  };
}
