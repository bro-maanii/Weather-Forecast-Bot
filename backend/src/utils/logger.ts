/**
 * Minimal, dependency-free structured-ish logger.
 * Kept intentionally small for Milestone 1; can be swapped for pino/winston later.
 */

type LogMeta = unknown;

function format(level: string, message: string): string {
  return `[${new Date().toISOString()}] [${level}] ${message}`;
}

export const logger = {
  info(message: string, meta?: LogMeta): void {
    if (meta === undefined) console.log(format('INFO', message));
    else console.log(format('INFO', message), meta);
  },
  warn(message: string, meta?: LogMeta): void {
    if (meta === undefined) console.warn(format('WARN', message));
    else console.warn(format('WARN', message), meta);
  },
  error(message: string, meta?: LogMeta): void {
    if (meta === undefined) console.error(format('ERROR', message));
    else console.error(format('ERROR', message), meta);
  },
  debug(message: string, meta?: LogMeta): void {
    if (process.env.NODE_ENV === 'production') return;
    if (meta === undefined) console.debug(format('DEBUG', message));
    else console.debug(format('DEBUG', message), meta);
  },
};
