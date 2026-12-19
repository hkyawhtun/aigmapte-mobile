/// <reference types="jest" />
import { mmss, startCountdown } from '../speech/countdown';

describe('startCountdown (preparation timer)', () => {
  let now = 0;
  const clock = () => now;
  beforeEach(() => { jest.useFakeTimers(); now = 0; });
  afterEach(() => jest.useRealTimers());

  const advance = (ms: number) => { for (let t = 0; t < ms; t += 250) { now += 250; jest.advanceTimersByTime(250); } };

  it('ticks down by wall-clock seconds and fires onDone exactly once at zero', () => {
    const ticks: number[] = [];
    const onDone = jest.fn();
    startCountdown(3, { onTick: s => ticks.push(s), onDone }, clock);
    advance(1000);
    expect(ticks.at(-1)).toBe(2);
    advance(2000);
    expect(ticks.at(-1)).toBe(0);
    advance(2000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('stays on time when the JS thread stalls', () => {
    const ticks: number[] = [];
    startCountdown(35, { onTick: s => ticks.push(s), onDone: () => {} }, clock);
    now += 10_000; // a 10 s stall, then one late tick
    jest.advanceTimersByTime(250);
    expect(ticks.at(-1)).toBe(25);
  });

  it('can be stopped without starting the recording', () => {
    const onDone = jest.fn();
    const stop = startCountdown(1, { onTick: () => {}, onDone }, clock);
    stop();
    advance(3000);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('formats seconds as mm:ss', () => {
    expect(mmss(35)).toBe('00:35');
    expect(mmss(125)).toBe('02:05');
  });
});
