/**
 * Haptic feedback patterns that communicate meaning without requiring reading.
 * Essential for rural UX where screens may be hard to read in sunlight.
 */
export const HapticPatterns = {
  SCAN_SUCCESS: [100, 50, 100, 50, 100],        // Three short pulses
  POLICY_SHOCK: [200, 100, 200, 100, 400],       // SOS pattern
  CONFIRM: [80, 40, 80],                          // Quick double tap
  SYNC_SUCCESS: [60, 30, 60, 30, 60, 30, 60],   // Rapid repeating
  ERROR: [300, 200, 300],                          // Two long pulses
};

export function vibrate(pattern) {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

/**
 * Visual feedback flash — works on all browsers including iOS Safari
 * where navigator.vibrate is not supported.
 */
export function flashScreen(color = '#22c55e') {
  const flash = document.createElement('div');
  flash.style.cssText = `
    position: fixed; inset: 0; z-index: 99999;
    background: ${color}; opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease-out;
  `;
  document.body.appendChild(flash);

  requestAnimationFrame(() => {
    flash.style.opacity = '0.3';
    setTimeout(() => {
      flash.style.opacity = '0';
      setTimeout(() => flash.remove(), 200);
    }, 150);
  });
}
