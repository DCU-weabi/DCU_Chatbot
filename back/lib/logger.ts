type Level = "debug" | "info" | "warn" | "error";

const levels: Record<Level, number> = {
  debug: 10, 
  info: 20, 
  warn: 30, 
  error: 40,
};

function shouldLog(level: Level) { 
  const env = (process.env.LOG_LEVEL as Level) || "info";
  return levels[level] >= levels[env];
}

function log(level: Level, msg: string, meta?: unknown) {
  if (!shouldLog(level)) return;
  const entry = { 
    level,
    msg,
    meta,
    time: new Date().toISOString(),
};

if (level === "warn") {
  console.warn(JSON.stringify(entry));
} else if (level === "error") {
  console.error(JSON.stringify(entry));
} else {
  console.log(JSON.stringify(entry));
}
}

export const logger = {
  debug: (msg: string, meta?: unknown) => log("debug", msg, meta),
  info: (msg: string, meta?: unknown) => log("info", msg, meta),
  warn: (msg: string, meta?: unknown) => log("warn", msg, meta),
  error: (msg: string, meta?: unknown) => log("error", msg, meta),
};
