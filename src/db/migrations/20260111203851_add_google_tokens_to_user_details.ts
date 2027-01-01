import type { Knex } from 'knex';

export function up(knex: Knex) {
  return knex.schema.alterTable('user_details', (table: Knex.AlterTableBuilder) => {
    table.text('google_access_token').nullable();
    table.text('google_refresh_token').nullable();
    table.timestamp('google_token_expires_at').nullable();
  });
}

export function down(knex: Knex) {
  return knex.schema.alterTable('user_details', (table: Knex.AlterTableBuilder) => {
    table.dropColumn('google_access_token');
    table.dropColumn('google_refresh_token');
    table.dropColumn('google_token_expires_at');
  });
}
