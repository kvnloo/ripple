import { createElement } from 'react';
import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { VoiceRibbon } from '../src/desk/VoiceRibbon';
import { parseStatus } from '../src/desk/attention/bus';

it('keeps concurrent work in the stage and the ribbon, ignoring malformed entries', () => {
  const tasks = [{id: 'a', title: 'Layout'}, {id: 'b', title: 'Playback'}];
  const state = {phase: 'thinking' as const, delegation: tasks[1], delegations: tasks};
  expect(parseStatus({...state, delegations: [null, ...tasks, {}]})).toMatchObject({delegations: tasks});
  vi.stubGlobal('window', {});
  try {
    const markup = renderToStaticMarkup(createElement(VoiceRibbon, {s:{ ...state, connected: true }}));
    expect(markup).toContain('Layout');
    expect(markup).toContain('Playback');
    const old = renderToStaticMarkup(createElement(VoiceRibbon, {s:{ phase: 'thinking', delegation: tasks[1], connected: true }}));
    expect(old).toContain('Playback');
  } finally { vi.unstubAllGlobals(); }
});