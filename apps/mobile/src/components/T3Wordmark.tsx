import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 2;
  return (
    <Svg
      accessibilityLabel="KQ"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="0 0 120 60"
    >
      <ThemedPath d="M8 6H24V27L46 6H64L40 30L66 54H48L24 33V54H8Z" color={props.color} colorClassName={props.colorClassName} fill="currentColor" />
      <ThemedPath d="M92 6C78.2 6 67 16.8 67 30C67 43.2 78.2 54 92 54C105.8 54 117 43.2 117 30C117 16.8 105.8 6 92 6ZM92 17C99.7 17 106 22.8 106 30C106 37.2 99.7 43 92 43C84.3 43 78 37.2 78 30C78 22.8 84.3 17 92 17Z" color={props.color} colorClassName={props.colorClassName} fill="currentColor" fillRule="evenodd" />
      <ThemedPath d="M99 39L116 56H104L92 44Z" color={props.color} colorClassName={props.colorClassName} fill="currentColor" />
    </Svg>
  );
}
