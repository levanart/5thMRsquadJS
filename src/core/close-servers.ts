export interface ClosableServer {
  id: number;
  rcon: { close: () => Promise<unknown> };
  logs: { close: () => Promise<void> };
}

export interface ShutdownHooks {
  destroyManager: (id: number) => Promise<void> | void;
  onError?: (scope: string, error: unknown) => void;
  timeoutMs?: number;
}

const boundedClose = async (
  fn: () => Promise<unknown> | void,
  timeoutMs: number,
) => {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      Promise.resolve().then(fn),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Shutdown timeout')),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const closeServers = async (
  servers: ClosableServer[],
  hooks: ShutdownHooks,
): Promise<void> => {
  for (const server of servers) {
    try {
      await boundedClose(
        () => hooks.destroyManager(server.id),
        hooks.timeoutMs ?? 10000,
      );
    } catch (e) {
      hooks.onError?.(`plugins[${server.id}]`, e);
    }
    try {
      await boundedClose(() => server.rcon.close(), hooks.timeoutMs ?? 10000);
    } catch (e) {
      hooks.onError?.(`rcon[${server.id}]`, e);
    }
    try {
      await boundedClose(() => server.logs.close(), hooks.timeoutMs ?? 10000);
    } catch (e) {
      hooks.onError?.(`logs[${server.id}]`, e);
    }
  }
};
