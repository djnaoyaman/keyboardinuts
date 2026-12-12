export function needsKeyboardNotice(nav, matches) {
  const ua = nav.userAgent || '';
  const touchPoints = nav.maxTouchPoints || 0;
  const platform = nav.platform || '';
  // iPadOS Safari can identify itself as a Mac, even with a trackpad attached.
  const desktopStyleIPad = platform === 'MacIntel' && touchPoints > 1;
  if (nav.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(ua) || desktopStyleIPad) return true;
  // A touch-only tablet can also request a desktop UA. Do not classify a
  // touch-capable PC by screen width, or a laptop with a mouse as a tablet.
  return touchPoints > 0 &&
    matches('(hover: none) and (pointer: coarse)') &&
    !matches('(any-pointer: fine)');
}

if (typeof document !== 'undefined') {
  const notice = document.getElementById('keyboard-device-notice');
  if (notice && needsKeyboardNotice(navigator, query => matchMedia(query).matches)) notice.hidden = false;
}
