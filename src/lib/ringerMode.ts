export type DeviceRingerMode = 'normal' | 'silent' | 'vibrate';

export interface DeviceRingerStatus {
  mode: DeviceRingerMode;
  isNormal: boolean;
  supported: boolean;
}

interface CapacitorRingerModePlugin {
  getStatus: () => Promise<{ mode?: DeviceRingerMode; isNormal?: boolean }>;
  addListener?: (
    eventName: 'ringerModeChange',
    listenerFunc: (status: { mode?: DeviceRingerMode; isNormal?: boolean }) => void
  ) => Promise<{ remove: () => Promise<void> }> | { remove: () => Promise<void> };
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    Plugins?: {
      RingerMode?: CapacitorRingerModePlugin;
    };
  };
}

function getNativeRingerPlugin(): CapacitorRingerModePlugin | null {
  if (typeof window === 'undefined') return null;
  return (window as CapacitorWindow).Capacitor?.Plugins?.RingerMode ?? null;
}

function normalizeStatus(
  raw: { mode?: DeviceRingerMode; isNormal?: boolean } | null | undefined,
  supported: boolean
): DeviceRingerStatus {
  if (!raw) {
    return { mode: 'normal', isNormal: true, supported };
  }
  const mode: DeviceRingerMode =
    raw.mode === 'silent' || raw.mode === 'vibrate' || raw.mode === 'normal'
      ? raw.mode
      : raw.isNormal === false
      ? 'silent'
      : 'normal';
  const isNormal = typeof raw.isNormal === 'boolean' ? raw.isNormal : mode === 'normal';
  return { mode, isNormal, supported };
}

export async function getDeviceRingerStatus(): Promise<DeviceRingerStatus> {
  const plugin = getNativeRingerPlugin();
  if (!plugin) {
    return { mode: 'normal', isNormal: true, supported: false };
  }

  try {
    const res = await plugin.getStatus();
    return normalizeStatus(res, true);
  } catch {
    return { mode: 'normal', isNormal: true, supported: false };
  }
}

export function subscribeDeviceRingerMode(
  onChange: (status: DeviceRingerStatus) => void
): () => void {
  const plugin = getNativeRingerPlugin();
  if (!plugin || !plugin.addListener) {
    return () => {};
  }

  let disposed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  try {
    const maybePromise = plugin.addListener('ringerModeChange', (raw) => {
      if (!disposed) {
        onChange(normalizeStatus(raw, true));
      }
    });

    if (maybePromise && typeof (maybePromise as Promise<unknown>).then === 'function') {
      void (maybePromise as Promise<{ remove: () => Promise<void> }>)
        .then((handle) => {
          if (disposed) {
            void handle.remove().catch(() => {});
          } else {
            removeHandle = handle.remove;
          }
        })
        .catch(() => {});
    } else if (maybePromise && typeof (maybePromise as { remove?: () => Promise<void> }).remove === 'function') {
      removeHandle = (maybePromise as { remove: () => Promise<void> }).remove;
    }
  } catch {
    // Ignore listener setup errors on unsupported environments
  }

  return () => {
    disposed = true;
    if (removeHandle) {
      void removeHandle().catch(() => {});
    }
  };
}
