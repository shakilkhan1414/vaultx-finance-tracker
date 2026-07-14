import { useCallback } from 'react';
import { useData } from '../context/DataContext';
import {
  playIncomeSound, playExpenseSound, playUndoSound, playDeleteSound,
} from './sounds';

export function useSounds() {
  const { settings } = useData();
  const enabled = settings?.soundsEnabled ?? false;

  const play = useCallback(
    (kind) => {
      if (!enabled) return;
      switch (kind) {
        case 'income': playIncomeSound(); break;
        case 'expense': playExpenseSound(); break;
        case 'undo': playUndoSound(); break;
        case 'delete': playDeleteSound(); break;
        default: break;
      }
    },
    [enabled]
  );

  return play;
}
