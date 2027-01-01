import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('blocks', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('name', 250).notNullable();
    table.string('description', 1000).defaultTo(null);
    table.timestamp('start_date').defaultTo(knex.fn.now());
    table.timestamp('end_date').defaultTo(null);
    table.boolean('deleted').defaultTo(false);
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('blocks');
}
