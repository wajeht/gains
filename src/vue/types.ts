import type {
  Block,
  Comment,
  Exercise,
  ExerciseCategory,
  Flag,
  Log,
  Message,
  PageInfo,
  Session,
  Tag,
  UserWithDetails,
  Variables,
  Video,
  WorkoutSet,
} from '../db/tables.ts';

export type {
  AccessCode,
  ApiKey,
  Block,
  Exercise,
  ExerciseCategory,
  Message,
  PageInfo,
} from '../db/tables.ts';

/** The pages set flags to true or false, while the API returns 0 or 1. */
type Editable<T> = { [K in keyof T]: T[K] extends Flag ? T[K] | boolean : T[K] };

/** A log with everything that belongs to it. */
export interface LogDetails extends Editable<Log> {
  log_id: number;
  sets: WorkoutSet[];
  videos: Video[];
  tags: Tag[];
  duplicateSetLoading?: boolean;
}

/** A session joined with its block, variables and user. */
export interface SessionDetails extends Editable<
  Session & Omit<Variables, keyof Session> & Pick<Block, 'description'>
> {
  session_id: number;
  block_name: string | null;
  username: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture_url: string;
  /** The community page keeps the log it shows on the list itself. */
  logs: LogDetails[] & { currentLogStep?: number };
  videos: Video[];
  counts_of_comments: number;
}

/** A comment joined with the user who wrote it. */
export interface CommentDetails extends Comment {
  comment_id: number;
  username: string;
  profile_picture_url: string;
}

export type UserProfile = Editable<UserWithDetails>;

/** The session list puts the logs where the JSON of the session goes. */
export type SessionListItem = Omit<Session, 'json'> & { json: Log[] };

/** Variables joined with the session they were logged for. */
export interface VariablesDetails extends Variables {
  session_rpe: number | null;
}

export interface WeightIn extends Variables {
  date: string;
  trend: number;
}

export interface RecentPr extends WorkoutSet {
  e1rm: number;
  name: string;
  showRecentPrDetails: boolean;
}

export interface SetHistory extends WorkoutSet {
  e1RM: number;
  exercise_name: string;
  category_name: string;
}

export type SetsHistory = SetHistory[] & { pagination?: PageInfo };

export interface ExerciseDetails extends Exercise {
  category_name: string;
}

/** The exercises of one category, for picking several at once. */
export interface ExerciseGroup {
  id: number;
  category_name: string;
  exercises: Exercise[];
}

/** What was just added is shown before the server has given it an id. */
export type NewCategory = Partial<Omit<ExerciseCategory, 'user_id'>> & {
  user_id: number | null;
  exercises_counts?: number;
};
export type NewExercise = Partial<Omit<ExerciseDetails, 'exercise_category_id' | 'user_id'>> & {
  user_id: number | null;
  exercise_category_id: number | string;
};

export interface BlockDetails extends Block {
  exercises: {
    exercise_id: number;
    name: string;
    sets: number;
    reps: number;
    volume: number;
    e1rm: number;
  }[];
  sessions: Session[];
}

export type NamedRow = Pick<Exercise, 'id' | 'name'>;

export interface SearchResults {
  exercises: NamedRow[];
  sessions: NamedRow[];
  blocks: NamedRow[];
  users: Pick<UserWithDetails, 'id' | 'username'>[];
}

export interface Conversation {
  user: Pick<
    UserWithDetails,
    'id' | 'username' | 'first_name' | 'last_name' | 'profile_picture_url'
  >;
  lastMessage?: Message;
  unreadCount: number;
}

export interface Follows {
  followers: UserProfile[];
  followings: UserProfile[];
}

export interface AdminSession extends Omit<Session, 'json'> {
  username: string;
  logs: number;
  videos: number;
}

export interface AdminVideo extends Video {
  name: string;
  private: Flag;
  username: string;
}

/** Every report has its own fields. */
export interface ReportRow {
  id?: number;
  exercise_id: number;
  name: string;
  [field: string]: any;
}
