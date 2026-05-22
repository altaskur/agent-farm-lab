import { useEffect } from 'react';
import { useEconomyStore, RECOVERY_TICK_MS } from '../store/useEconomyStore';
import { useGameStore } from '../store/useGameStore';

export const EconomyTicker = () => {
  const recoveryTick     = useEconomyStore((s) => s.recoveryTick);
  const checkMarketEvent = useEconomyStore((s) => s.checkMarketEvent);
  const isPaused         = useGameStore((s) => s.isPaused);

  useEffect(() => {
    if (isPaused) return;

    recoveryTick();
    checkMarketEvent();

    const recoveryInterval = setInterval(recoveryTick, RECOVERY_TICK_MS);
    const eventInterval = setInterval(checkMarketEvent, 30_000);

    return () => {
      clearInterval(recoveryInterval);
      clearInterval(eventInterval);
    };
  }, [isPaused, recoveryTick, checkMarketEvent]);

  return null;
};
