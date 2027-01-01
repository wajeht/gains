import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('access_codes', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('name', 250).notNullable();
    table.string('code', 250).notNullable();
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table.boolean('deleted').defaultTo(false);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('access_codes');
}
