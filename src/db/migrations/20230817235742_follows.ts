import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('follows', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();
    table
      .integer('follower_id')
      .references('id')
      .inTable('users')
      .onDelete('CASCADE')
      .onUpdate('CASCADE')
      .notNullable();
    table
      .integer('following_id')
      .references('id')
      .inTable('users')
      .onDelete('CASCADE')
      .onUpdate('CASCADE')
      .notNullable();
    table.unique(['following_id', 'follower_id']);
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('follows');
}
