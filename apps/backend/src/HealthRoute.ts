import { HttpRouter, HttpServerResponse } from 'effect/http';

export const HealthRoute = HttpRouter.add('GET', '/health', HttpServerResponse.text('ok'));
