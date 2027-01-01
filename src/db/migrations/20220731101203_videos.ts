import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('videos', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('video_url', 1000).defaultTo(null);
    table.string('video_path', 1000).defaultTo(null);
    table.string('screenshot_url', 1000).defaultTo(null);
    table.string('screenshot_path', 1000).defaultTo(null);
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table.integer('log_id').references('id').inTable('logs').onDelete('CASCADE').notNullable();
    table.integer('session_id').references('id').inTable('sessions').onDelete('CASCADE');
    table.jsonb('json').defaultTo(null);
    table.boolean('deleted').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('videos');
}
