import type { ReactNode } from 'react';
import { canOfferLevelUp, promotionCopy } from '../engine/promotion';
import type { CompletedSet } from '../types/game';

interface PostSetActionsProps {
  set: CompletedSet;
  promotionBarPercent: number;
  playLevel: number;
  onMasterMore: () => void;
  onLevelUp: () => void;
  extra?: ReactNode;
}

export function PostSetActions({
  set,
  promotionBarPercent,
  playLevel,
  onMasterMore,
  onLevelUp,
  extra,
}: PostSetActionsProps) {
  const offerLevelUp = canOfferLevelUp(set, { promotionBarPercent, playLevel });
  return (
    <div className="post-set-choice">
      <p className="end-set-note">{promotionCopy(promotionBarPercent, offerLevelUp)}</p>
      <div className="end-set-actions">
        {offerLevelUp ? (
          <button type="button" className="btn btn-primary" onClick={onLevelUp}>
            Level up
          </button>
        ) : null}
        <button type="button" className={`btn ${offerLevelUp ? 'btn-accent' : 'btn-primary'}`} onClick={onMasterMore}>
          Master this more
        </button>
        {extra}
      </div>
    </div>
  );
}
