// React listens to `animationend` only when the browser has AnimationEvent, which jsdom lacks. It checks once, when
// react-dom loads, so this runs before anything imports it.
if (typeof window !== 'undefined' && !('AnimationEvent' in window)) Object.assign(window, { AnimationEvent: Event });
