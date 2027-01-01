import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('exercises', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table.string('name', 250).notNullable();
    table.boolean('deleted').defaultTo(false);
    table
      .integer('exercise_category_id')
      .references('id')
      .inTable('exercise_categories')
      .onDelete('CASCADE')
      .notNullable();
    table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('exercises');
}
