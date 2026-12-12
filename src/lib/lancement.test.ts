// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { retirerLancement } from './lancement';

describe('écran de lancement (spec 040)', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('remplit la barre, s’efface puis disparaît', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="lancement"><span class="lancement-avance" style="animation: x 4s"></span></div>';
    retirerLancement();
    const l = document.getElementById('lancement')!;
    expect(l.classList.contains('fini')).toBe(true);
    expect(l.getAttribute('aria-hidden')).toBe('true');
    expect(l.querySelector<HTMLElement>('.lancement-avance')!.style.transform).toBe('scaleX(1)');
    vi.advanceTimersByTime(300);
    expect(document.getElementById('lancement')).toBeNull();
  });

  it('ne fait rien sans écran ni deux fois', () => {
    expect(() => retirerLancement()).not.toThrow();
    document.body.innerHTML = '<div id="lancement"></div>';
    retirerLancement();
    retirerLancement();
    expect(document.getElementById('lancement')!.dataset.fin).toBe('1');
  });
});
