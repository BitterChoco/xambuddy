import { Text } from "@/components/ui/pixel-font";
import type { TextProps } from "react-native";

export function PixelScreenTitle(props: TextProps) {
  return <Text {...props} numberOfLines={1} />;
}
