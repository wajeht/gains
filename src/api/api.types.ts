import type express from 'express';
import type { Id } from '../db/tables.ts';

export type { NextFunction, Response } from 'express';

export interface AuthUser {
  user_id: number;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      /** Set by `authenticateUser`, which every route but the sign-in ones goes through. */
      user: AuthUser;
    }
  }
}

/** The query fields the routes read, after the validators have converted them. */
export interface Query {
  code?: string;
  currentPage?: number;
  exercise_category_id?: Id;
  follower_id?: number;
  following_id?: number;
  order_by?: string;
  perPage?: number;
  q?: string;
  search?: string;
  state?: string;
  /** Always there on the routes that read it: their validators require it. */
  user_id: Id;
}

export type Request = express.Request<Record<string, string>, any, any, Query>;

export interface Pagination {
  perPage: number | null;
  currentPage: number | null;
}

/** For middlewares that work on every route, whatever its parameters are. */
export type AnyRequest = express.Request<any, any, any, any>;
