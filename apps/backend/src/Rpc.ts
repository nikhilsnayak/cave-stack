import { AppRpcs } from '@cave-stack/contracts/AppRpcs';
import { Layer } from 'effect';
import { RpcServer } from 'effect/rpc';

import { TodoHandlersLayer } from '#modules/Todo/Handlers.ts';

import { RpcDefectBoundaryMiddlewareLayer } from './RpcDefectBoundary.ts';

export const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.provide(TodoHandlersLayer),
  Layer.provide(RpcDefectBoundaryMiddlewareLayer),
);
