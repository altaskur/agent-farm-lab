import { useBridgeStore } from '../../store/useBridgeStore';

export const BridgeControl = () => {
  const wsEnabled   = useBridgeStore((s) => s.wsEnabled);
  const wsConnected = useBridgeStore((s) => s.wsConnected);
  const setWsEnabled = useBridgeStore((s) => s.setWsEnabled);

  const toggle = () => setWsEnabled(!wsEnabled);

  const icon   = wsEnabled ? (wsConnected ? '🟢' : '🟡') : '🔌';
  const label  = wsEnabled ? (wsConnected ? 'Bridge conectado' : 'Bridge conectando…') : 'Bridge WS desactivado';

  return (
    <button
      onClick={toggle}
      title={label}
      className="fixed bottom-[72px] right-5 z-50 w-10 h-10 rounded-full bg-black/70 border border-white/10 backdrop-blur-md shadow-xl flex items-center justify-center text-lg hover:bg-black/90 transition-colors"
    >
      {icon}
    </button>
  );
};
