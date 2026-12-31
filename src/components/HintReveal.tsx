import { useStoryOn } from '../engine/storyHooks';

export function HintReveal({ hint }: { hint: string }) {
  const storyOn = useStoryOn();
  if (!storyOn) {
    return (
      <div className="feedback-banner">
        <strong>Here&apos;s a hint:</strong> {hint}
      </div>
    );
  }
  return (
    <div className="feedback-banner helper-line" data-helper="Glow">
      <span className="helper-avatar glow" aria-hidden="true">
        G
      </span>
      <p>
        <strong>I&apos;m Glow.</strong> Here&apos;s a hint: {hint}
      </p>
    </div>
  );
}
