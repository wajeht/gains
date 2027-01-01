import type { Pagination } from '../../api.types.ts';
import type { Id, User, UserDetails, UserWithDetails, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';
import { pick } from 'lodash-es';
import dayjs from 'dayjs';

const PERSONAL_COLUMNS = ['first_name', 'last_name', 'bio', 'birth_date', 'weight'];

export function getAllUsers({
  search,
  asAdmin = false,
  pagination = { perPage: null, currentPage: null },
}: {
  search?: string;
  asAdmin?: boolean;
  pagination?: Pagination;
}) {
  const term = `%${search}%`;

  let query = db
    .select('*', 'u.id as id', 'u.deleted as deleted')
    .from('users as u')
    .leftJoin('user_details as ud', 'u.id', 'ud.user_id')
    .whereRaw(
      `
      (ud.first_name like ?
      or ud.last_name like ?
      or u.username like ?
      ${asAdmin ? 'or u.email like ?' : ''})
      `,
      asAdmin ? [term, term, term, term] : [term, term, term],
    )
    .modify((users) => {
      if (!asAdmin) users.andWhere('u.deleted', false);
    })
    .orderBy('u.id', 'desc')
    .paginate({
      ...pagination,
      isLengthAware: true,
    });

  return query;
}

export async function createUser(body: Write<User>) {
  return db
    .insert({ ...body })
    .into('users')
    .returning('*')
    .then(async ([user]) => {
      const { id } = user;
      await db
        .insert({ user_id: id, verified: true, verified_at: new Date() })
        .into('user_details');
      return db
        .select('*', 'users.id as id')
        .from('users')
        .leftJoin('user_details', 'users.id', 'user_details.user_id')
        .where({ 'users.id': id });
    });
}

export function findUserById(id: Id) {
  return db
    .select('*', 'users.id as id', 'users.deleted as deleted')
    .from('users')
    .leftJoin('user_details', 'users.id', 'user_details.user_id')
    .where({ 'users.id': id });
}

export function findUserByParam(param: Write<User>) {
  return db.select('*').from('users').where(param);
}

export async function updateUserById(
  id: Id,
  body: Write<UserWithDetails>,
  { asAdmin = false } = {},
) {
  const u = pick(body, ['username', 'email', 'deleted']);

  await db
    .update({ ...u, updated_at: new Date() })
    .from('users')
    .where({ id });

  const ud = pick(body, [
    ...PERSONAL_COLUMNS,
    'profile_picture_url',
    'verified',
    'deleted',
    'created_at',
    ...(asAdmin ? ['role'] : []),
  ]);

  await db
    .update({ ...ud, updated_at: new Date() })
    .from('user_details')
    .where({ user_id: id });

  return findUserById(id);
}

export function deleteUser(id: Id) {
  return db.update({ deleted: true }).from('users').where({ id }).returning('*');
}

export function updatePersonalInformation(uid: Id, body: Write<UserDetails>) {
  return db
    .update(pick(body, PERSONAL_COLUMNS))
    .from('user_details')
    .where({ user_id: uid })
    .returning('*');
}

export function updateAccountInformation(id: Id, body: Write<User>) {
  return db
    .update(pick(body, ['email', 'username']))
    .from('users')
    .where({ id })
    .returning('*');
}

export function deleteUserData(user_id: Id) {
  return Promise.all([
    db.update({ deleted: true }).from('comments').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('videos').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('variables').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('sets').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('logs').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('sessions').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('blocks').where({ user_id }).returning('*'),
    db.update({ deleted: true }).from('access_codes').where({ user_id }).returning('*'),
  ]);
}

export function restoreUserData(user_id: Id) {
  return Promise.all([
    db.update({ deleted: false }).from('comments').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('videos').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('variables').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('sets').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('logs').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('sessions').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('blocks').where({ user_id }).returning('*'),
    db.update({ deleted: false }).from('access_codes').where({ user_id }).returning('*'),
  ]);
}

export function postRestoreUser(user_id: Id) {
  return db.update({ deleted: false }).from('users').where({ id: user_id }).returning('*');
}

export function getAllUsersWhoseBirthdayIsToday() {
  const TODAY = dayjs().format('YYYY-MM-DD');
  return db
    .select('*')
    .from('users')
    .leftJoin('user_details', 'users.id', 'user_details.user_id')
    .andWhere({ birth_date: TODAY });
}
