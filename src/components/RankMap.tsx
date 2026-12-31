import { currentPlaceCopy, mapOpenCopy, mapPlacesForRank } from '../engine/story';
import { rankProgress, type RankPathProgress } from '../engine/ranks';
import { useStoryOn } from '../engine/storyHooks';
import type { RankId } from '../types/game';

interface RankMapProps {
  rankId: RankId;
  progress?: Partial<RankPathProgress>;
  onStartRankTest?: () => void;
}

export function RankMap({ rankId, progress = {}, onStartRankTest }: RankMapProps) {
  const storyOn = useStoryOn();
  if (!storyOn) return null;
  const places = mapPlacesForRank(rankId);
  const ranks = rankProgress({ ...progress, rankId });

  return (
    <section className="rank-map" aria-label="My rank map">
      <p className="preference-kicker">My map</p>
      <p className="rank-map-here">{currentPlaceCopy(rankId)}</p>
      <ol className="rank-map-places">
        {places.map((place) => (
          <li key={place.rankId} className={`rank-map-place ${place.status}`} data-place={place.place} data-status={place.status}>
            <strong>{place.place}</strong>
            <span>
              {place.status === 'here' ? "I'm here" : place.status === 'open' ? 'This place is open' : "I'll open this later"}
            </span>
          </li>
        ))}
      </ol>
      <p className="rank-map-note">{mapOpenCopy(rankId, progress)}</p>
      {ranks.next && onStartRankTest ? (
        <button type="button" className="btn btn-sm rank-map-test" onClick={onStartRankTest}>
          {ranks.testPending ? 'My rank test is ready' : 'Take a rank test'}
        </button>
      ) : null}
    </section>
  );
}
