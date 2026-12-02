import * as Cloudflare from '@alchemy.run/cloudflare';

export const Database = Cloudflare.D1.Database('CaveStackDb', {
  migrations: `${import.meta.dirname}/src/lib/db/migrations`,
});
