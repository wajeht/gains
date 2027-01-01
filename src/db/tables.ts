import type { Knex } from 'knex';
import type { Pagination } from '../api/api.types.ts';

/** SQLite has no booleans or dates: it returns 0 or 1, and text or milliseconds. */
export type Flag = 0 | 1;
export type Timestamp = string | number;

export type Id = number | string;

interface Row {
  id: number;
  created_at: Timestamp;
  updated_at: Timestamp;
}

interface Deletable extends Row {
  deleted: Flag;
}

export interface User extends Deletable {
  email: string;
  username: string;
}

export interface UserDetails extends Deletable {
  user_id: number;
  first_name: string | null;
  last_name: string | null;
  bio: string | null;
  role: string;
  birth_date: string | null;
  weight: number | null;
  profile_picture_url: string | null;
  profile_picture_path: string | null;
  verified: Flag;
  verified_at: Timestamp | null;
  google_access_token: string | null;
  google_refresh_token: string | null;
  google_token_expires_at: Timestamp | null;
}

/** A user joined with their details. */
export type UserWithDetails = User & Omit<UserDetails, keyof Deletable>;

export interface AccessCode extends Deletable {
  user_id: number;
  name: string;
  code: string;
}

export interface ApiKey extends Deletable {
  user_id: number;
  key: string;
}

export interface Block extends Deletable {
  user_id: number;
  name: string;
  description: string | null;
  start_date: Timestamp;
  end_date: Timestamp | null;
}

export interface Comment extends Deletable {
  user_id: number;
  session_id: number;
  comment: string;
  json: string | null;
}

export interface ExerciseCategory extends Deletable {
  user_id: number;
  name: string;
}

export interface Exercise extends Deletable {
  user_id: number;
  exercise_category_id: number;
  name: string;
}

export interface Follow extends Row {
  follower_id: number;
  following_id: number;
}

export interface Log extends Deletable {
  user_id: number;
  session_id: number;
  exercise_id: number;
  name: string;
  notes: string | null;
  collapsed: Flag;
  private: Flag;
  sets_notes_visibility: Flag;
  json: string | null;
}

export interface Message extends Row {
  sender_id: number;
  recipient_id: number;
  content: string;
  read_at: Timestamp | null;
}

export interface Session extends Deletable {
  user_id: number;
  block_id: number | null;
  name: string;
  notes: string | null;
  start_date: Timestamp;
  end_date: Timestamp | null;
  session_rpe: number | null;
  json: string | null;
}

export interface WorkoutSet extends Deletable {
  user_id: number;
  session_id: number;
  log_id: number;
  exercise_id: number;
  reps: number | null;
  rpe: number | null;
  weight: number | null;
  notes: string | null;
}

export interface Tag extends Deletable {
  user_id: number;
  log_id: number;
  name: string;
  json: string | null;
}

export interface Variables extends Deletable {
  user_id: number;
  session_id: number | null;
  body_weight: number | null;
  caffeine_intake: number | null;
  calories_prior_session: number | null;
  total_calories: number | null;
  water_prior_session: number | null;
  total_water: number | null;
  hours_of_sleep: number | null;
  stress_level: number | null;
  json: string | null;
}

export interface Video extends Deletable {
  user_id: number;
  log_id: number;
  session_id: number | null;
  youtube_video_id: string | null;
  youtube_url: string | null;
  youtube_embed_url: string | null;
  youtube_thumbnail: string | null;
}

/** What a row can be written with: knex converts booleans, dates and numeric text. */
export type Write<T> = {
  [K in keyof T]?:
    | T[K]
    | Knex.Raw
    | (T[K] extends Flag ? boolean : never)
    | (number extends T[K] ? Id : never)
    | (Timestamp extends T[K] ? Date : never);
};

type Table<T extends object> = Knex.CompositeTableType<T, Write<T>, Write<T>>;

declare module 'knex/types/tables.js' {
  interface Tables {
    access_codes: Table<AccessCode>;
    api_keys: Table<ApiKey>;
    blocks: Table<Block>;
    comments: Table<Comment>;
    exercise_categories: Table<ExerciseCategory>;
    exercises: Table<Exercise>;
    follows: Table<Follow>;
    logs: Table<Log>;
    messages: Table<Message>;
    sessions: Table<Session>;
    sets: Table<WorkoutSet>;
    tags: Table<Tag>;
    user_details: Table<UserDetails>;
    users: Table<User>;
    variables: Table<Variables>;
    videos: Table<Video>;
  }
}

/** Lets `where` take the same values as a write, and columns with their table in front. */
type Condition<T> = Write<T> & { [column: `${string}.${string}`]: Id | boolean | null };

export interface PageInfo {
  currentPage: number;
  perPage: number;
  from: number;
  to: number;
  total: number;
  lastPage: number;
  prevPage: number | null;
  nextPage: number | null;
}

declare module 'knex' {
  namespace Knex {
    interface Where<TRecord extends {} = any, TResult = unknown> {
      (object: Condition<ResolveTableType<TRecord>>): QueryBuilder<TRecord, TResult>;
    }

    interface QueryBuilder<TRecord extends {} = any, TResult = any> {
      /** knex-paginate's own types leave out the selected columns and the null it allows. */
      paginate(
        params: Pagination & { isLengthAware: true },
      ): QueryBuilder<
        TRecord,
        { data: Awaited<QueryBuilder<TRecord, TResult>>; pagination: PageInfo }
      >;
    }
  }
}
