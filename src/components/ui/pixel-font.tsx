import {
  Text as NativeText,
  TextInput as NativeTextInput,
  StyleSheet,
  type TextInputProps,
  type TextProps,
} from "react-native";

export const PIXEL_FONT_REGULAR = "PressStart2P_400Regular";

export function Text({ style, ...props }: TextProps) {
  return (
    <NativeText
      {...props}
      style={[style, text.text, { fontFamily: PIXEL_FONT_REGULAR }]}
    />
  );
}

export function TextInput({ style, ...props }: TextInputProps) {
  return (
    <NativeTextInput
      {...props}
      style={[style, { fontFamily: PIXEL_FONT_REGULAR, }]}
    />
  );
}

const text = StyleSheet.create({
  text: {
    color: "#fff",
    textShadowColor: "#000",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 3,
  },
});