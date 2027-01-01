<script setup lang="ts">
const groups = [
  {
    name: 'Sessions',
    endpoints: [
      ['GET', '/sessions?user_id={id}', 'List your sessions'],
      ['GET', '/sessions/{id}', 'Get a session with its logs, sets and videos'],
      ['POST', '/sessions', 'Start a session'],
      ['PATCH', '/sessions/{id}', 'Update or finish a session'],
      ['DELETE', '/sessions/{id}', 'Delete a session'],
      ['GET', '/sessions/community-sessions', "List everyone's finished sessions"],
    ],
  },
  {
    name: 'Logs and sets',
    endpoints: [
      ['POST', '/logs', 'Add an exercise to a session'],
      ['PATCH', '/logs/{id}/update-private-state', 'Share or hide a log'],
      ['DELETE', '/logs/{id}', 'Delete a log'],
      ['POST', '/sets', 'Add a set to a log'],
      ['PATCH', '/sets/{id}', 'Update a set'],
      ['DELETE', '/sets/{id}', 'Delete a set'],
    ],
  },
  {
    name: 'Exercises and blocks',
    endpoints: [
      ['GET', '/exercises', 'List your exercises'],
      ['GET', '/exercises/{id}', 'Get an exercise'],
      ['GET', '/exercises/{id}/history', 'Get the sets of an exercise'],
      ['POST', '/exercises', 'Add an exercise'],
      ['GET', '/exercise-categories', 'List your categories'],
      ['POST', '/exercise-categories', 'Add a category'],
      ['GET', '/blocks', 'List your blocks'],
      ['GET', '/blocks/{id}', 'Get a block with its sessions and lifts'],
      ['POST', '/blocks', 'Add a block'],
    ],
  },
  {
    name: 'Tracking',
    endpoints: [
      ['GET', '/variables/bodyweight/{user_id}', 'List your bodyweight'],
      ['GET', '/variables/calories/{user_id}', 'List your calories'],
      ['GET', '/variables/recovery/{user_id}', 'List your sleep and stress'],
      ['GET', '/variables/recent-prs/{user_id}', 'List your recent PRs'],
      ['POST', '/variables', 'Log any of them'],
      ['DELETE', '/variables/{id}?user_id={user_id}', 'Delete an entry'],
    ],
  },
  {
    name: 'Reports, search and access codes',
    endpoints: [
      ['GET', '/reports/average-intensity/{user_id}', 'Get the intensity of your recent sets'],
      ['GET', '/reports/maxes-over-time/{user_id}', 'List the lifts that recently improved'],
      ['GET', '/reports/high-rpe/{user_id}', 'List your recent sets with RPE 8 or higher'],
      ['GET', '/search?q={text}', 'Search your exercises, sessions, blocks and all users'],
      ['GET', '/access-codes', 'List your access codes'],
      ['POST', '/access-codes', 'Add an access code'],
      ['DELETE', '/access-codes/{id}', 'Delete an access code'],
    ],
  },
  {
    name: 'Users',
    endpoints: [
      ['GET', '/users?search={text}', 'Find users'],
      ['GET', '/users/{id}', 'Get a user'],
      ['PATCH', '/users/{id}', 'Update your account'],
      ['GET', '/users/{id}/followers', 'List who a user follows and is followed by'],
      ['POST', '/users/{id}/follow', 'Follow or unfollow a user'],
    ],
  },
];

const url = `${window.location.origin}/api/v1`;
</script>

<template>
  <div class="container px-4 mb-5">
    <h1>API Docs</h1>
    <p>
      Read and change your own data from scripts and other apps. Every path below starts with
      <code>{{ url }}</code>.
    </p>

    <h5>Authentication</h5>
    <p>
      Request a key under
      <router-link to="/dashboard/settings/data/api-keys"
        >Settings &gt; Request API Key</router-link
      >
      and send it in the <code>x-api-key</code> header. A key gives full access to your account, so
      keep it private. Deleting a key stops it from working.
    </p>
    <pre
      class="border rounded p-3"
    ><code>curl -H "x-api-key: YOUR_KEY" {{ url }}/blocks</code></pre>

    <h5>Responses</h5>
    <p>
      Requests and responses are JSON. The result is in <code>data</code>, and lists that take
      <code>perPage</code> and <code>currentPage</code> also return <code>pagination</code>. If
      something goes wrong, the reason is in <code>message</code> or <code>errors</code>.
    </p>

    <template v-for="group in groups" :key="group.name">
      <h5 class="mt-4">{{ group.name }}</h5>
      <div style="overflow: auto">
        <table class="table mb-0">
          <tbody>
            <tr v-for="[method, path, description] in group.endpoints" :key="method + path">
              <td style="width: 80px">
                <small class="fw-bold">{{ method }}</small>
              </td>
              <td class="text-nowrap">
                <code>{{ path }}</code>
              </td>
              <td>{{ description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
