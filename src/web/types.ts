import type { InferResponseType } from 'hono/client';
import type { api } from './api.ts';

export type Account = NonNullable<InferResponseType<typeof api.auth.me.$get>['user']>;
export type Block = InferResponseType<typeof api.blocks.$get>[number];
export type Category = InferResponseType<typeof api.categories.$get>[number];
export type Exercise = InferResponseType<typeof api.exercises.$get>[number];
export type Session = InferResponseType<(typeof api.sessions)[':id']['$get']>;
export type Log = Session['logs'][number];
export type WorkoutSet = Log['sets'][number];
export type FeedSession = InferResponseType<typeof api.feed.$get>['rows'][number];
export type Person = FeedSession['user'];
export type Profile = InferResponseType<typeof api.account.$get>;
export type AdminUser = InferResponseType<typeof api.admin.users.$get>['rows'][number];

export interface AdminQuery {
    readonly q: string;
    readonly page: string;
}
