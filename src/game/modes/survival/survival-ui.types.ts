import type { ImageStyle, StyleProp, TextStyle, ViewStyle } from "react-native";

/** Style-map bridge for UI components that share the survival screen's style sheet. */
export type SurvivalUiStyle = StyleProp<ViewStyle> &
  StyleProp<TextStyle> &
  StyleProp<ImageStyle>;

export type SurvivalUiStyles = Record<string, SurvivalUiStyle>;
