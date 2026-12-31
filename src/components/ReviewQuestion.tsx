import { MathText } from './MathText';
import type { SetReviewItem } from '../types/game';

export function ReviewQuestion({ item }: { item: Pick<SetReviewItem, 'prompt' | 'formula'> }) {
  return (
    <>
      <p className="end-set-prompt">{item.prompt}</p>
      {item.formula ? (
        <div className="formula-box end-set-formula">
          <MathText latex={item.formula} displayMode />
        </div>
      ) : null}
    </>
  );
}
