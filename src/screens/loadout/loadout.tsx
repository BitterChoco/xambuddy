import { LoadoutScreen } from "@/screens/loadout/loadout-screen";
import { useLoadoutState } from "@/screens/loadout/use-loadout-state";

/** Route-facing loadout component. State and screen composition live in dedicated hooks. */
export function Loadout() {
  const loadout = useLoadoutState();
  return <LoadoutScreen {...loadout} />;
}
