/** Body-portalled menu controls must remain interactive while the navbar is idle. */
export const MENU_POPOVER_SELECTOR = '[data-testid="site-ambience-options"], [data-testid="background-video-carousel"], [data-testid="site-mode-picker"], [data-testid="mobile-menu-skin-panel"]';

export type MenuPopoverPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export const getMenuPopoverPosition = (
  trigger: HTMLElement,
  panel: HTMLElement,
  preferredWidth: number,
): MenuPopoverPosition => {
  const margin = 12;
  const gap = 8;
  const triggerRect = trigger.getBoundingClientRect();
  const menu = trigger.closest<HTMLElement>(".rubrics-dialog, .mobile-menu-drawer");
  const menuRect = menu?.getBoundingClientRect();
  const bounds = {
    top: Math.max(margin, menuRect?.top ?? 0),
    right: Math.min(window.innerWidth - margin, menuRect?.right ?? window.innerWidth),
    bottom: Math.min(window.innerHeight - margin, menuRect?.bottom ?? window.innerHeight),
    left: Math.max(margin, menuRect?.left ?? 0),
  };
  const width = Math.max(0, Math.min(preferredWidth, bounds.right - bounds.left));
  const left = Math.min(
    Math.max(bounds.left, triggerRect.right - width),
    bounds.right - width,
  );
  const belowTop = triggerRect.bottom + gap;
  const availableBelow = Math.max(0, bounds.bottom - belowTop);
  const availableAbove = Math.max(0, triggerRect.top - gap - bounds.top);
  const contentHeight = Math.max(panel.scrollHeight, panel.getBoundingClientRect().height);
  const placeAbove = availableBelow < contentHeight && availableAbove > availableBelow;
  const availableHeight = placeAbove ? availableAbove : availableBelow;
  const maxHeight = Math.max(0, Math.min(contentHeight, availableHeight));

  return {
    top: placeAbove ? triggerRect.top - gap - maxHeight : belowTop,
    left,
    width,
    maxHeight,
  };
};
