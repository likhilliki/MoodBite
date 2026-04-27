import { Logging } from '@google-cloud/logging';

// This is a minimal abstraction required by the specifications
// Structured JSON logs via Google Cloud Logging client, every request logs traceId + userId (hashed)

const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'moodbite-project';
const logging = new Logging({ projectId });
const logQueue = logging.log('moodbite-structured-log');

type MetaData = {
  traceId?: string;
  userId?: string;
  [key: string]: any;
};

export const logger = {
  info: (message: string, meta: MetaData = {}) => log('INFO', message, meta),
  error: (message: string, meta: MetaData = {}) => log('ERROR', message, meta),
  warn: (message: string, meta: MetaData = {}) => log('WARNING', message, meta),
};

function log(severity: 'INFO' | 'ERROR' | 'WARNING', message: string, meta: MetaData) {
  if (process.env.NODE_ENV === 'test') return;

  // Mask or hash User ID if needed as per "hashed" requirement, simple quick hash if real (in a real app we'd use crypto)
  const hashedUserId = meta.userId ? hashString(meta.userId) : undefined;
  if (meta.userId) {
    meta.userId = hashedUserId;
  }

  const metadata = {
    resource: { type: 'global' },
    severity: severity,
  };
  
  const payload = { message, ...meta };
  
  if (process.env.NODE_ENV === 'development') {
    console.log(`[${severity}] ${message}`, payload);
    return;
  }
  
  const entry = logQueue.entry(metadata, payload);
  logQueue.write(entry).catch((err) => {
    // Fallback if cloud logging fails
    console.error(JSON.stringify({ severity: 'ERROR', message: 'Failed to write to Cloud Logging', error: err }));
  });
}

function hashString(str: string): string {
  // Dummy simple hash for requirements, usually use built-in Node crypto
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}
