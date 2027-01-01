import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.createTable('messages', (table: Knex.CreateTableBuilder) => {
    table.increments('id').primary();

    table
      .integer('sender_id')
      .references('id')
      .inTable('users')
      .onDelete('CASCADE')
      .onUpdate('CASCADE')
      .notNullable();

    table
      .integer('recipient_id')
      .references('id')
      .inTable('users')
      .onDelete('CASCADE')
      .onUpdate('CASCADE')
      .notNullable();

    table.text('content').notNullable();
    table.timestamp('read_at').defaultTo(null);

    table.timestamps(true, true);
  });
}

export async function down(knex: Knex) {
  await knex.schema.dropTableIfExists('messages');
}
