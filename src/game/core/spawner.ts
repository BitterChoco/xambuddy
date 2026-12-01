/** Shared spawn scheduling and entity-construction helpers for enemies and pickups. */
export function getWaveEnemyCount(wave: number) {
  return 4 + wave;
}
