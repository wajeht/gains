import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('comments', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('comment', 1000).notNullable();
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table
      .integer('session_id')
      .references('id')
      .inTable('sessions')
      .onDelete('CASCADE')
      .notNullable();
    table.jsonb('json').defaultTo(null);
    table.boolean('deleted').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('comments');
}
