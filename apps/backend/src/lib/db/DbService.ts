import type { D1Client } from '@effect/sql-d1/D1Client';
import { Context } from 'effect';

export class DbService extends Context.Service<DbService, D1Client>()(
  '@cave-stack/backend/Db/DbService',
) {}
