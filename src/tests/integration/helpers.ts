import type { Tables } from 'knex/types/tables.js';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { vi } from 'vitest';
import app from '../../app.ts';
import { jwt_secret } from '../../config/env.ts';
import db from '../../db/db.ts';
import type { Id, Write } from '../../db/tables.ts';

interface GoogleUser {
  email: string;
  verified_email: boolean;
  given_name: string;
  family_name?: string;
  picture?: string;
}

export const GOOGLE_USER: GoogleUser = {
  email: 'lifter@example.com',
  verified_email: true,
  given_name: 'Test',
  family_name: 'Lifter',
  picture: 'https://lh3.googleusercontent.com/picture',
};

/** Stands in for the two Google endpoints the OAuth callback calls. */
export function mockGoogle({ user = GOOGLE_USER, tokens = {}, tokenStatus = 200 } = {}) {
  const fetchMock = vi.fn(async (url: string | URL) => {
    const { origin, pathname } = new URL(url);
    if (origin === 'https://oauth2.googleapis.com' && pathname === '/token') {
      const body = {
        id_token: 'id-token',
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        expires_in: 3600,
        ...tokens,
      };
      return Response.json(body, { status: tokenStatus });
    }
    if (origin === 'https://www.googleapis.com' && pathname === '/oauth2/v1/userinfo') {
      return Response.json(user);
    }
    throw new Error(`Unexpected request to ${origin}${pathname}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Goes through the whole Google sign-in and returns the agent holding its cookies. */
export async function signIn() {
  const agent = request.agent(app);
  const start = await agent.get('/api/auth/google');
  const state = new URL(start.headers.location).searchParams.get('state');
  const response = await agent.get('/api/auth/google/redirect').query({ code: 'code', state });
  return { agent, response };
}

/** Sign-in creates the default exercises without waiting for them. */
export function waitForDefaultExercises(user_id: Id) {
  return vi.waitFor(async () => {
    const exercises = await db('exercises').where({ user_id });
    if (!exercises.length) throw new Error('No default exercises yet');
    return exercises;
  });
}

type Row<T extends keyof Tables> = Tables[T]['base'];

export async function insert<T extends keyof Tables>(table: T, row: Write<Row<T>>) {
  const [inserted] = await db<any>(table).insert(row).returning('*');
  return inserted as Row<T>;
}

/** Calls the API as the given user. */
export function as(user_id: Id, role = 'user') {
  const token = jwt.sign({ user_id, role }, jwt_secret);
  const call = (method: 'get' | 'post' | 'patch' | 'delete') => (url: string) =>
    request(app)[method](url).set('Authorization', `Bearer ${token}`);
  return { get: call('get'), post: call('post'), patch: call('patch'), delete: call('delete') };
}

export type Client = ReturnType<typeof as>;
