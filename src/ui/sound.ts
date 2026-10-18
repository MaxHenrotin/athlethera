let context: AudioContext | null = null;
const audio = () => (context ??= new AudioContext());

/** Browsers only let a page play sound after a tap: the tap that starts a run calls this. */
export function unlockSound() {
  void audio().resume();
}

/** A short beep for each of a countdown's last seconds, or a longer, higher one when it ends. */
export function beep(long: boolean) {
  const a = audio();
  const length = long ? 0.45 : 0.12;
  const tone = a.createOscillator();
  const volume = a.createGain();
  tone.frequency.value = long ? 1320 : 880;
  volume.gain.setValueAtTime(0.4, a.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, a.currentTime + length);
  tone.connect(volume).connect(a.destination);
  tone.start(a.currentTime);
  tone.stop(a.currentTime + length);
}
