<script setup lang="ts">
import type { CommentDetails, LogDetails, SessionDetails } from '../../types.ts';
import { onMounted, ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import api from '@utils/fetch-with-style.ts';
import Backheader from './headers/Backheader.vue';
import useAppStore from '../../store/app.store.ts';
import useUserStore from '../../store/user.store.ts';
import dayjs from 'dayjs';

const appStore = useAppStore();
const userStore = useUserStore();
const router = useRouter();

const props = defineProps({
  id: String,
});

const alert = reactive({
  type: '',
  msg: '',
});

const currentSessionDetails = reactive({} as SessionDetails);
const currentLogStep = ref(0);
const comment = ref('');
const comments = ref<CommentDetails[]>([]);
const postACommentLoading = ref(false);
const deleteACommentSelectedId = ref(-1);
const deleteACommentSelectedIndex = ref(-1);
const deleteACommentLoading = ref(false);

onMounted(async () => {
  appStore.loading = true;

  // sessions
  const s = await getCurrentSessionDetails();
  Object.assign(currentSessionDetails, s);
  currentSessionDetails.logs = s.logs.filter((x: LogDetails) => x.videos.length) || []; // only disable post with videos

  // comments
  const c = await fetchComments();
  comments.value = c || [];
  appStore.loading = false;
});

async function getCurrentSessionDetails() {
  try {
    const res = await api.get(`/api/v1/sessions/${props.id}`);
    const json = await res.json();
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    const [result] = json.data;

    return result;
  } catch (e: any) {
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function deleteAComment() {
  try {
    deleteACommentLoading.value = true;

    const res = await api.delete(`/api/v1/comments/${deleteACommentSelectedId.value}`);
    const json = await res.json();
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    clearAndDismissDeleteACommentModal();
    deleteACommentLoading.value = false;

    comments.value = comments.value.filter(
      (_cur, index) => index != deleteACommentSelectedIndex.value,
    );
  } catch (e: any) {
    clearAndDismissDeleteACommentModal();
    deleteACommentLoading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearAndDismissDeleteACommentModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('delete-a-comment')!);
  modal.hide();
  deleteACommentLoading.value = false;
}

async function fetchComments() {
  try {
    const res = await api.get(`/api/v1/comments/sessions/${currentSessionDetails.session_id}`);
    const json = await res.json();
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    return json.data;
  } catch (e: any) {
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function postAComment() {
  try {
    postACommentLoading.value = true;

    const body = {
      user_id: userStore.user.id,
      session_id: currentSessionDetails.session_id,
      comment: comment.value,
    };

    const res = await api.post(`/api/v1/comments`, body);
    const json = await res.json();
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    postACommentLoading.value = false;

    json.data[0].username = userStore.user.username;
    comments.value.push(json.data[0]);
    comment.value = '';
  } catch (e: any) {
    postACommentLoading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}
</script>

<template>
  <!-- header -->
  <Backheader />

  <!-- video details -->
  <div v-if="!appStore.loading" class="animate__animated animate__fadeIn animate__faster">
    <div class="container px-3">
      <div class="my-3 d-flex flex-column gap-3">
        <!-- alert -->
        <div v-if="alert.type" :class="`alert-${alert.type}`" class="mb-0 alert">
          <span>{{ alert.msg }}</span>
        </div>

        <!-- video -->
        <div class="card shadow-sm border">
          <!-- title -->
          <div class="d-flex justify-content-between card-header text-truncate">
            <!-- left -->
            <div
              role="button"
              @click="router.push(`/dashboard/profile/${userStore.user.username}`)"
            >
              <img
                :src="
                  currentSessionDetails.profile_picture_url ??
                  `https://dummyimage.com/200x200/bdbdbd/000000.jpg`
                "
                width="24"
                height="24"
                class="rounded-circle me-2"
              />
              <span>{{ currentSessionDetails.username }}</span>
            </div>

            <!-- right -->
            <div
              class="d-flex justify-content-between gap-3 text-muted fw-light fst-italic"
              style="overflow: hidden !important"
            >
              <!-- session name -->
              <small class="d-inline-block text-truncate" style="max-width: 15rem">
                <router-link
                  v-if="userStore.user.id == currentSessionDetails.user_id"
                  :to="`/dashboard/sessions/${currentSessionDetails.session_id}`"
                  class="link-secondary text-decoration-none"
                  >{{ currentSessionDetails.name }}</router-link
                >
                <span v-else>
                  {{ currentSessionDetails.name }}
                </span>
              </small>
            </div>
          </div>

          <!-- body -->
          <span
            v-for="(log, index) in currentSessionDetails.logs"
            :key="`key-video-details${log.id}`"
          >
            <!-- log -->
            <span v-if="currentLogStep === index">
              <!-- video -->
              <div
                v-if="log?.videos?.length && log?.videos[0].youtube_embed_url"
                class="card card-body p-0 m-0 border-0"
              >
                <div class="video-wrapper ratio ratio-16x9">
                  <iframe
                    :src="log?.videos[0].youtube_embed_url"
                    referrerpolicy="strict-origin-when-cross-origin"
                    frameborder="0"
                    allow="
                      accelerometer;
                      autoplay;
                      clipboard-write;
                      encrypted-media;
                      gyroscope;
                      picture-in-picture;
                    "
                    allowfullscreen
                  ></iframe>
                </div>
              </div>

              <!-- dots -->
              <div
                v-if="currentSessionDetails.logs?.length > 1"
                class="d-flex gap-2 justify-content-center m-0 p-0"
              >
                <div
                  role="button"
                  @click="currentLogStep = i"
                  v-for="(l, i) in currentSessionDetails.logs"
                  :key="`key-dot-${l.id}`"
                >
                  <i
                    class="bi m-0 p-0"
                    :class="{
                      'bi-circle-fill': currentLogStep === i,
                      'bi-circle': currentLogStep !== i,
                    }"
                    style="font-size: 0.6rem"
                  ></i>
                </div>
              </div>

              <!-- body -->
              <div class="card-body">
                <!-- title group -->
                <div class="d-flex gap-3 align-items-center">
                  <!-- title -->
                  <h5 class="card-title">{{ log.name }}</h5>

                  <!-- tags -->
                  <small v-if="log.tags" class="d-flex gap-2 mb-2">
                    <small
                      v-for="(t, i) in log?.tags"
                      :key="i"
                      class="fw-light text-muted rounded px-2 d-block"
                      style="background-color: #ededed"
                      >{{ t.name }}</small
                    >
                  </small>
                </div>

                <p class="card-text">
                  <!-- notes -->
                  <span>
                    {{ log.notes }}
                  </span>

                  <!-- sets -->
                  <span
                    class="d-flex flex-column"
                    :class="{ 'pt-0': !log.notes, 'pt-2': log.notes }"
                  >
                    <small v-for="set in log.sets" :key="`key-set-${set.id}`">
                      1 set(s) x {{ set.reps }} rep(s) x {{ set.weight }}
                      {{ appStore.unitLabel }} @{{ set.rpe }} rpe
                      {{ set.notes ? `- ${set.notes}` : '' }}
                    </small>
                  </span>
                </p>
              </div>
            </span>
          </span>

          <!-- footer -->
          <div class="card-footer">
            <span class="d-flex justify-content-between text-muted">
              <!-- left -->
              <span class="d-flex align-items-center gap-2">
                <!-- date -->
                <small
                  ><i class="bi bi-calendar-check me-1"></i
                  >{{ dayjs(currentSessionDetails.created_at).format('YYYY/MM/DD') }}</small
                >

                <!-- session -->
                <small>
                  <router-link
                    v-if="userStore.user.id === currentSessionDetails.user_id"
                    class="link-secondary text-decoration-none"
                    :to="`/dashboard/sessions/${currentSessionDetails.session_id}`"
                  >
                    <i class="bi bi-journal-text"></i>
                    {{ currentSessionDetails.session_id }}
                  </router-link>
                </small>

                <!-- block -->
                <small v-if="currentSessionDetails.block_name">
                  <router-link
                    v-if="userStore.user.id === currentSessionDetails.user_id"
                    :to="`/dashboard/blocks/${currentSessionDetails.block_id}`"
                    class="link-secondary text-decoration-none"
                  >
                    <i class="bi bi-bricks me-1"></i>{{ currentSessionDetails.block_name }}
                  </router-link>
                  <span v-else
                    ><i class="bi bi-bricks me-1"></i>{{ currentSessionDetails.block_name }}</span
                  >
                </small>
              </span>

              <!-- right -->
              <div class="d-flex align-items-center gap-2">
                <!-- comment -->
                <small v-if="appStore.community"
                  ><i class="bi bi-chat me-1"></i>{{ comments.length || 0 }}</small
                >
              </div>
            </span>
          </div>
        </div>

        <!-- comments -->
        <div
          v-if="comments.length && appStore.community"
          class="d-flex flex-column gap-3"
          v-auto-animate
        >
          <div
            v-for="(comment, index) in comments"
            :key="`comment-key-${comment.id}`"
            class="card shadow-sm border"
          >
            <div class="card-body">
              <!-- title -->
              <span class="d-flex justify-content-between align-items-center mb-1">
                <!-- left -->
                <span class="d-flex justify-content-between align-items-center gap-1">
                  <h5 class="card-title m-0 p-0">{{ comment.username }}</h5>

                  <small v-if="userStore.user.id === comment.user_id">
                    <i class="bi bi-check-circle-fill text-primary"></i>
                  </small>
                </span>

                <!-- right -->
                <small class="text-muted d-flex justify-content-between gap-2">
                  <!-- calendar -->
                  <span
                    ><i class="bi bi-calendar-check me-1"></i>
                    {{ dayjs(comment.created_at).format('YYYY/DD/MM') }}</span
                  >

                  <!-- trash -->
                  <span
                    v-if="userStore.user.id === comment.user_id"
                    @click="
                      (
                        (deleteACommentSelectedId = comment.id),
                        (deleteACommentSelectedIndex = index)
                      )
                    "
                    role="button"
                    data-bs-toggle="modal"
                    data-bs-target="#delete-a-comment"
                    ><i class="bi bi-trash"></i>
                  </span>
                </small>
              </span>

              <!-- comment -->
              <small class="card-text">
                {{ comment.comment }}
              </small>
            </div>
          </div>
        </div>

        <!-- post a comment -->
        <div v-if="appStore.community" class="card shadow-sm border">
          <div class="card-body">
            <form @submit.prevent="postAComment()">
              <!-- textarea -->
              <textarea
                v-model="comment"
                class="form-control mb-3"
                name="comment"
                id="comment"
                rows="3"
              ></textarea>

              <!-- button -->
              <button
                type="submit"
                class="btn btn-dark"
                :disabled="postACommentLoading || !comment.length"
              >
                <div
                  v-if="postACommentLoading"
                  class="spinner-border spinner-border-sm"
                  role="status"
                >
                  <span class="visually-hidden">Loading...</span>
                </div>
                <span v-if="!postACommentLoading"> Submit </span>
                <span v-if="postACommentLoading"> Loading... </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- delete a comment modal -->
  <form
    v-if="appStore.community"
    @submit.prevent="deleteAComment()"
    class="modal fade px-2 py-5"
    id="delete-a-comment"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <!-- header -->
        <div class="modal-header">
          <h5 class="modal-title">
            Delete:
            <span class="fw-light"> id {{ deleteACommentSelectedId }}</span>
          </h5>
          <button
            @click="clearAndDismissDeleteACommentModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
            :disabled="deleteACommentLoading"
          ></button>
        </div>

        <!-- body -->
        <div class="modal-body">
          <p class="mb-0 pb-0 text-center">
            Are you sure you want to delete this comment ? This cannot be undone!
          </p>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- cancel -->
          <button
            @click="clearAndDismissDeleteACommentModal()"
            v-if="!deleteACommentLoading"
            type="reset"
            class="btn btn-danger"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- confirm -->
          <button type="submit" class="btn btn-success" :disabled="deleteACommentLoading">
            <div
              v-if="deleteACommentLoading"
              class="spinner-border spinner-border-sm"
              role="status"
            >
              <span class="visually-hidden">Loading...</span>
            </div>

            <span v-if="!deleteACommentLoading"> Confirm </span>
            <span v-if="deleteACommentLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>
</template>

<style scoped>
.video-wrapper {
  aspect-ratio: 1/1;
  width: auto;
  height: auto;
  overflow: hidden;
}

.video {
  height: 100%;
  width: 100%;
  object-fit: cover;
}

video::-webkit-media-controls {
  visibility: hidden;
}

video::-webkit-media-controls-enclosure {
  visibility: visible;
}
</style>
