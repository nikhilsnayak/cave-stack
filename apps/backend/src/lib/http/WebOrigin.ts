import { Context, type Option } from 'effect';

export class WebOrigin extends Context.Service<WebOrigin, Option.Option<string>>()(
  '@cave-stack/backend/WebOrigin',
) {}
