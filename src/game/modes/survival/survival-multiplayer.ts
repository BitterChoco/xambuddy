/** Pure survival multiplayer protocol message builders and parsers; socket lifecycle stays in the screen. */

export type SurvivalMultiplayerCommand =
  | {
      type: "command";
      action:
        | "pause-toggle"
        | "give-up"
        | "restart"
        | "start-game"
        | "skip-wave";
    }
  | { type: "command"; action: "choose-power-up"; powerUpId: string };

export function serializeSurvivalCommand(
  command: SurvivalMultiplayerCommand,
): string {
  return JSON.stringify(command);
}

export function parseSurvivalMessage(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
