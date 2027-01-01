import type { Knex } from 'knex';

export async function up(knex: Knex) {
  await knex.schema.alterTable('videos', (table: Knex.AlterTableBuilder) => {
    table.string('youtube_video_id', 255).defaultTo(null);
    table.string('youtube_url', 500).defaultTo(null);
    table.string('youtube_embed_url', 500).defaultTo(null);
    table.string('youtube_thumbnail', 500).defaultTo(null);
  });
}

export async function down(knex: Knex) {
  await knex.schema.alterTable('videos', (table: Knex.AlterTableBuilder) => {
    table.dropColumn('youtube_video_id');
    table.dropColumn('youtube_url');
    table.dropColumn('youtube_embed_url');
    table.dropColumn('youtube_thumbnail');
  });
}
