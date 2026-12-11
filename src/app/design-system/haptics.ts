/** Short tap where the browser allows it. iPhone Safari does not, so visuals carry feedback. */
export function tapFeedback() {
  navigator.vibrate?.(12);
}
