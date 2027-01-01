import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('users', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('email', 250).notNullable().unique();
    table.string('username', 250).notNullable().unique();
    table.boolean('deleted').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('users');
}
