/** Pure constants and table values used by the survival arena and combat loop. */

import { ARENA_WIDTH } from "@/game/character/enemy/enemy-system";

export {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BOSS_AREA_RADIUS,
  BOSS_ATTACK_TELEGRAPH_DURATION,
  BOSS_DASH_DURATION,
  BOSS_DASH_SPEED,
  BOSS_ENTRANCE_DURATION,
  BOSS_REPOSITION_INTERVAL,
  BOSS_REPOSITION_SPEED,
  BOSS_WARNING_DURATION,
  ENEMY_DEATH_FADE_DURATION,
  ENEMY_HEALTH_PER_LEVEL,
  MAX_ACTIVE_ENEMIES,
  WAVES_PER_ARENA
} from "@/game/character/enemy/enemy-system";

export const PLAYER_RADIUS = 18;
export const MAX_HEALTH = 100;
export const PLAYER_SPEED = 140;
export const SPEED_BOOST_DURATION = 120;
export const SPEED_BOOST_MULTIPLIER = 1.55;
export const RAPID_FIRE_DURATION = 120;
export const NORMAL_FIRE_COOLDOWN = 0.22;
export const RAPID_FIRE_COOLDOWN = 0.11;
export const HIGH_DAMAGE_DURATION = 120;
export const HIGH_DAMAGE_MULTIPLIER = 2;
export const DASH_COOLDOWN = 2.2;
export const BULLET_SPEED = 260;
export const GRENADE_SPEED = 250;
export const GRENADE_BLAST_RADIUS = 82;
export const GRENADE_DAMAGE = 200;
export const GRENADE_MIN_RANGE = 70;
export const GRENADE_MAX_RANGE = 280;
export const GRENADE_RANGE_DRAG_DISTANCE = 64;
export const DEFAULT_GRENADE_RANGE = 200;
export const REGULAR_WAVE_COUNTDOWN_DURATION = 3;
export const BOSS_WAVE_COUNTDOWN_DURATION = 60;
export const REVIVE_DURATION = 5;
export const REVIVE_RANGE = 58;
export const REVIVE_HEALTH = 50;
export const GHOST_SIZE = 34;
export const ORB_ATTACK_RANGE = 195;
export const ORB_ATTACK_COOLDOWN = 0.62;
export const ORB_ATTACK_DAMAGE = 10;
export const ORB_BEAM_DURATION = 0.16;
export const BULLET_IMPACT_DURATION = 0.2;
export const BOSS_ADD_COUNT = 10;
export const BOSS_ADD_SPAWN_INTERVAL = 10;
export const BOSS_ADD_WARNING_DURATION = 2;
export const BOSS_CHEST_PICKUP_DELAY_MS = 3000;
export const BOSS_ADD_FIRST_WARNING_DELAY =
  BOSS_ADD_SPAWN_INTERVAL - BOSS_ADD_WARNING_DURATION;
export const WARP_TRANSITION_DURATION = 5;
export const PLAYER_HURT_SOUND_COOLDOWN_MS = 1000;
export const BOSS_LAUGH_COOLDOWN_MS = 5000;

export const BOSS_ENTRY_REST = { x: ARENA_WIDTH / 2, y: 92 };
