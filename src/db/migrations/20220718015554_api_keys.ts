import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('api_keys', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('key', 500).notNullable().unique();
    table.boolean('deleted').defaultTo(false);
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('api_keys');
}
