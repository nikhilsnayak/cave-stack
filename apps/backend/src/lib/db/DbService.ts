import type { EffectSQLiteD1Database } from 'drizzle-orm/effect-d1';
import { Context } from 'effect';

export class DbService extends Context.Service<DbService, EffectSQLiteD1Database>()(
  '@cave-stack/backend/Db/DbService',
) {}
