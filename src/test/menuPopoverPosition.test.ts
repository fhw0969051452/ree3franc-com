import { expect, it } from "vitest";
import { getMenuPopoverPosition } from "@/components/menuPopoverPosition";

it("places a desktop popover above its trigger when the trigger is near the bottom edge", () => {
  const triggerTop = window.innerHeight - 70;
  const trigger = {
    closest: () => null,
    getBoundingClientRect: () => ({
      top: triggerTop,
      bottom: triggerTop + 48,
      left: 20,
      right: 68,
      width: 48,
      height: 48,
    }),
  } as unknown as HTMLElement;
  const panel = {
    scrollHeight: 240,
    getBoundingClientRect: () => ({ height: 240 }),
  } as HTMLElement;

  const position = getMenuPopoverPosition(trigger, panel, 224);

  expect(position.top).toBe(triggerTop - 8 - 240);
  expect(position.maxHeight).toBe(240);
});
