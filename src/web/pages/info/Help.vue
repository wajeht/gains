<script setup lang="ts">
import { videoLimit } from '../../../contracts/videos.ts';
import InfoPage from './InfoPage.vue';
</script>
<template>
    <InfoPage title="Help">
        <p>
            Is your question not here?
            <a href="https://github.com/wajeht/gains/issues" target="_blank" rel="noreferrer"
                >Ask it on GitHub</a
            >.
        </p>
        <h2>How do I put Gains on my phone?</h2>
        <p>
            Open this page in the browser of your phone. On an iPhone, tap Share and then Add to
            Home Screen. On Android, open the menu and tap Install app.
        </p>
        <h2>Who can see what I log?</h2>
        <p>
            Only you, until you share an exercise. Then everyone can see it once you finish the
            session. What you note about sleep, stress and food always stays private.
        </p>
        <h2>Where do my videos go?</h2>
        <p>
            To your own YouTube channel, after you connect it. A video can have up to
            {{ videoLimit / 1024 / 1024 }} MB. Removing a video from Gains doesn’t delete it from
            YouTube.
        </p>
        <h2>How does Gains estimate my max?</h2>
        <p>
            Every rep you do or could still have done counts as 3% of your max. A set of 5 at RPE 8
            leaves two reps in the tank, so it counts as 7 reps.
        </p>
        <h2>Do I have to fill in my age and weight?</h2>
        <p>No. They’re optional, and only your weight shows up on your profile.</p>
        <h2>Can I take my data with me or delete it?</h2>
        <p>
            Yes, both are in your settings. The download has everything as CSV files. Deleting is
            final.
        </p>
        <h2>Is Gains free?</h2>
        <p>Yes, and the code is open source.</p>
    </InfoPage>
</template>
