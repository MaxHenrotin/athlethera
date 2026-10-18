// jsdom has no Web Audio: this stands in for it and records the pitch of every tone played.
export const tones: number[] = [];

const node = () => ({ connect: (next: unknown) => next });
class FakeAudioContext {
  currentTime = 0;
  destination = node();
  resume = async () => {};
  createGain = () => ({ ...node(), gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
  createOscillator = () => {
    const osc = { ...node(), frequency: { value: 0 }, start: () => void tones.push(osc.frequency.value), stop() {} };
    return osc;
  };
}
if (typeof window !== 'undefined') Object.assign(window, { AudioContext: FakeAudioContext });
