import * as React from "react";
import type { View } from "react-native";
import {
  Button as PaperButton,
  type ButtonProps,
} from "react-native-paper";

export const Button = React.forwardRef<View, ButtonProps>(
  ({ style, ...props }, ref) => (
    <PaperButton
      {...props}
      ref={ref}
      style={[style, { borderRadius: 4 }]}
    />
  ),
);

Button.displayName = "Button";

export default Button;
