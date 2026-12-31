import { OPEN_PLAY_COPY } from '../engine/progressReport';

export function TrackNotReady() {
  return (
    <div className="game-card" role="status">
      <div className="game-card-body">
        <h1 style={{ marginTop: 0, fontSize: '22px' }}>This track is not ready yet</h1>
        <p style={{ marginBottom: 0 }}>
          I do not have questions for the tracks you picked yet. Open settings and add a track that already has questions, or keep this pick saved until those questions are ready. {OPEN_PLAY_COPY}
        </p>
      </div>
    </div>
  );
}
