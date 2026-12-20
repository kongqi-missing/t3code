import type { AccessibilityActionEvent } from "react-native";
import { Pressable, View } from "react-native";

import { cn } from "../../lib/cn";
import { SymbolView } from "./AppSymbol";
import { RowPressable } from "./RowPressable";
import { TreeRowBody, TreeRowControls, TreeRowDisclosure } from "./TreeRow.shared";
import type { TreeRowAction, TreeRowProps } from "./TreeRow.types";

export { TREE_TEXT_INSET, TreeBranch } from "./TreeRow.shared";

/**
 * The whole row is one VoiceOver element, so trailing actions sit inside it and are offered as
 * custom actions. The 44pt box is a real layout box, so a touch anywhere in it never opens the row.
 */
export function TreeRow(props: TreeRowProps) {
  const { onPress, stop, action } = props;
  const rowAction: TreeRowAction | null = stop
    ? { ...stop, icon: "stop.fill", actionName: "stop" }
    : (action ?? null);
  const actionName = rowAction?.actionName ?? "action";
  const body = (
    <TreeRowBody
      {...props}
      controls={
        rowAction || onPress ? (
          <TreeRowControls>
            {rowAction ? <CompactRowActionButton action={rowAction} /> : null}
            {onPress ? <TreeRowDisclosure disclosure={props.disclosure} /> : null}
          </TreeRowControls>
        ) : null
      }
    />
  );
  const accessibility = {
    accessible: true,
    accessibilityLabel: props.accessibilityLabel,
    accessibilityHint: props.accessibilityHint,
    accessibilityState: props.accessibilityState,
    accessibilityActions: [
      ...(onPress ? [{ name: "activate" }] : []),
      ...(rowAction && !rowAction.disabled
        ? [{ name: actionName, label: rowAction.accessibilityLabel }]
        : []),
    ],
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === "activate") onPress?.();
      if (event.nativeEvent.actionName === actionName && rowAction && !rowAction.disabled) {
        rowAction.onPress();
      }
    },
  };
  return onPress ? (
    <RowPressable
      {...accessibility}
      accessibilityRole={props.accessibilityRole ?? "link"}
      onPress={onPress}
      className="active:opacity-70"
    >
      {body}
    </RowPressable>
  ) : (
    <View {...accessibility}>{body}</View>
  );
}

function CompactRowActionButton(props: { readonly action: TreeRowAction }) {
  const { disabled } = props.action;
  return (
    // Never `disabled`: a disabled Pressable declines the touch and the row would open instead.
    <Pressable
      accessible={false}
      onPress={disabled ? undefined : props.action.onPress}
      className="size-11 items-center justify-center"
    >
      <View
        className={cn(
          "size-7 items-center justify-center rounded-full",
          disabled ? "bg-subtle-strong" : "bg-danger",
        )}
      >
        <SymbolView
          name={props.action.icon}
          size={12}
          tintColorClassName={disabled ? "accent-icon-subtle" : "accent-danger-foreground"}
        />
      </View>
    </Pressable>
  );
}
