<script setup lang="ts">
import InfoPage from './InfoPage.vue';

const groups = [
    {
        name: 'Sessions',
        endpoints: [
            ['GET', '/sessions?page=1', 'List your sessions'],
            ['GET', '/sessions/{id}', 'Get a session with its exercises, sets and videos'],
            ['POST', '/sessions', 'Start a session'],
            ['PATCH', '/sessions/{id}', 'Change or finish a session'],
            ['DELETE', '/sessions/{id}', 'Delete a session'],
            ['POST', '/sessions/{id}/logs', 'Add exercises to a session'],
            ['GET', '/sessions/{id}/comments', 'List the comments'],
            ['POST', '/sessions/{id}/comments', 'Write a comment'],
        ],
    },
    {
        name: 'Logs, sets and videos',
        endpoints: [
            ['PATCH', '/logs/{id}', 'Change the notes, the tags or who can see it'],
            ['DELETE', '/logs/{id}', 'Delete a log'],
            ['POST', '/logs/{id}/sets', 'Add a set'],
            ['PUT', '/sets/{id}', 'Change a set'],
            ['DELETE', '/sets/{id}', 'Delete a set'],
            ['POST', '/logs/{id}/videos', 'Upload a video. The body is the file itself'],
            ['GET', '/videos?userId={id}&page=1', 'List someone’s videos'],
            ['DELETE', '/videos/{id}', 'Remove a video'],
        ],
    },
    {
        name: 'Exercises and blocks',
        endpoints: [
            ['GET', '/exercises', 'List your exercises'],
            ['GET', '/exercises/{id}', 'Get an exercise with its progress'],
            ['GET', '/exercises/{id}/history?page=1', 'List every set of an exercise'],
            ['POST', '/exercises', 'Add an exercise'],
            ['GET', '/categories', 'List your categories'],
            ['POST', '/categories', 'Add a category'],
            ['GET', '/blocks', 'List your blocks'],
            ['GET', '/blocks/{id}', 'Get a block with its sessions and lifts'],
            ['POST', '/blocks', 'Add a block'],
        ],
    },
    {
        name: 'Trackers and reports',
        endpoints: [
            ['GET', '/check-ins?kind=weight&page=1', 'List weight, calories or recovery'],
            ['GET', '/check-ins/csv?kind=weight', 'The same as a CSV file'],
            ['POST', '/check-ins', 'Add an entry'],
            ['DELETE', '/check-ins/{id}', 'Delete an entry'],
            ['GET', '/reports/records', 'Your best set of each lift'],
            ['GET', '/reports/progress', 'Lifts that got stronger'],
            ['GET', '/reports/intensity', 'How heavy you train'],
            ['GET', '/reports/hard-sets', 'Sets with an RPE of 8 or more'],
            ['GET', '/reports/weigh-ins', 'Your latest weigh-ins with the change'],
        ],
    },
    {
        name: 'People',
        endpoints: [
            ['GET', '/feed?people=everyone&page=1', 'Shared sessions of everyone or following'],
            ['GET', '/search?q={text}', 'Search people and your own training'],
            ['GET', '/users/{username}', 'Get a profile'],
            ['GET', '/users/{username}/sessions?page=1', 'List someone’s shared sessions'],
            ['PUT', '/users/{username}/follow', 'Follow someone'],
            ['DELETE', '/users/{username}/follow', 'Unfollow someone'],
            ['GET', '/messages', 'List your conversations'],
            ['GET', '/messages/{username}?page=1', 'Read a conversation'],
            ['POST', '/messages/{username}', 'Send a message'],
        ],
    },
] as const;
const url = location.origin + '/api';
</script>
<template>
    <InfoPage title="API docs">
        <p>
            Read and change your own data from scripts and other apps. Every path starts with
            <code>{{ url }}</code>.
        </p>
        <h2>Authentication</h2>
        <p>
            Create a key in your <RouterLink to="/settings">settings</RouterLink> and send it with
            every request. It can do almost everything you can, so keep it private. Only your
            account settings and keys are out of its reach.
        </p>
        <pre
            class="bg-muted mb-4 overflow-x-auto rounded-md p-4 text-sm"
        ><code>curl -H "Authorization: Bearer YOUR_KEY" {{ url }}/blocks</code></pre>
        <h2>Answers</h2>
        <p>
            Requests and answers are JSON, and times are in milliseconds since 1970. Lists with a
            <code>page</code> answer with <code>rows</code>, <code>total</code> and
            <code>pages</code>. When something goes wrong, <code>error</code> says why.
        </p>
        <section v-for="group in groups" :key="group.name">
            <h2>{{ group.name }}</h2>
            <dl class="divide-y rounded-lg border text-sm">
                <div
                    v-for="[method, path, text] in group.endpoints"
                    :key="method + path"
                    class="px-4 py-2"
                >
                    <dt class="font-mono wrap-anywhere">
                        <strong>{{ method }}</strong> {{ path }}
                    </dt>
                    <dd class="text-muted-foreground">{{ text }}</dd>
                </div>
            </dl>
        </section>
    </InfoPage>
</template>
