import type { GridState, ElementNode } from '../types/state';
import { composeGrid } from './composer';

export function randomizeGrid(state: GridState): ElementNode[] {
  return composeGrid(state, 'auto');
}
