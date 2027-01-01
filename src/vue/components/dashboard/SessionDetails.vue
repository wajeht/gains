<script setup lang="ts">
import type {
  Exercise,
  ExerciseCategory,
  ExerciseGroup,
  LogDetails,
  SessionDetails,
} from '../../types.ts';
// components
import SessionDetailsHeader from '../../components/dashboard/headers/SessionDetailsHeader.vue';
import Loading from '../../components/dashboard/Loading.vue';
import InsideLoading from '../shared/InsideLoading.vue';

// helpers
import api from '@utils/fetch-with-style.ts';
import { calculateE1RM, gainsCurrentDateTime, filesize } from '@utils/helpers.ts';

// nodejs
import dayjs from 'dayjs';
import { pickBy, pick, omit } from 'lodash-es';

import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime); // use plugin

// vue
import { ref, reactive, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

// stores
import useUserStore from '../../store/user.store.ts';
import useAppStore from '../../store/app.store.ts';

// vue use
const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const appStore = useAppStore();

// props

const props = defineProps({
  sid: Number,
});

// data
const alert = reactive({
  type: '',
  msg: '',
});
const loading = ref(false);
const today = dayjs().format('YYYY/MM/DD');
// eslint-disable-next-line vue/no-dupe-keys
const sid = ref<string | null>(null);
const currentSessionDetails = reactive({} as SessionDetails);

const getExercisesReadyLoading = ref(false);

const chooseExercises = ref<Exercise[]>([]);
const chooseCategories = ref<ExerciseCategory[]>([]);
const chooseExerciseCategoryId = ref<number | null>(null);
const chooseExerciseId = ref<number | null>(null);
const addAExerciseLoading = ref(false);
const addAExerciseNoteLoading = ref(false);
const addAExerciseNoteLogId = ref<number | null>(null);
const addAExerciseShowAllExercises = ref(false);
const addAExerciseAllExercises = ref<ExerciseGroup[]>([]);
const addAExerciseAllExercisesChecked = ref<Exercise[]>([]);

const set = reactive({
  id: null as number | null,
  set_index: null as number | null,
  log_index: null as number | null,
  log_id: null as number | null,
  exercise_id: null as number | null,
  user_id: null as number | null,
  session_id: null as number | null,
  exercise_name: null as string | null,
  reps: null as number | null,
  rpe: null as number | null,
  weight: null as number | null,
  notes: null as string | null,
});
const addASetLoading = ref(false);
const addASetExerciseId = ref<number | null>(null);
const addASetExerciseIndex = ref<number | null>(null);
const addASetLogId = ref<number | null>(null);
const addASetEnableDisableOtherFields = ref(false);

const modifyASetEnableDisableOtherFields = ref(false);
const modifyASetLoading = ref(false);

const deleteASetLoading = ref(false);

const completeCurrentSessionShowHideOtherFields = ref(false);
const completeCurrentSessionLoading = ref(false);
const deleteCurrentSessionLoading = ref(false);

const tagName = ref('');
const addATagLoading = ref(false);
const addATagLogIndex = ref<number | null>(null);
const addATagLogId = ref<number | null>(null);

const uploadAVideoLoading = ref(false);
const uploadAVideoLogId = ref<number | null>(null);
const uploadAVideoLogIndex = ref<number | null>(null);
const uploadAVideoExerciseName = ref<string | null>(null);
const video = ref<HTMLInputElement | null>(null);
const videoPreview = ref<HTMLVideoElement | null>(null);
const videoPreviewFileExist = ref(false);
const videoFileSize = ref(0);

const deleteALogLoading = ref(false);
const deleteALogLogObject = ref<LogDetails | null>(null);
const deleteALogLogIndex = ref<number | null>(null);

// watches
//  update exercise db as changes in categories
watch(chooseExerciseCategoryId, async (currentValue, _oldValue) => {
  const uec = await getUserExerciseByCategoryId(currentValue);
  chooseExercises.value = uec || [];
});

// mounts
onMounted(async () => {
  appStore.loading = true;

  // initialized current session details on load
  sid.value = String(route.params.sid);
  const s = await getCurrentSessionDetails();
  Object.assign(currentSessionDetails, s);
  currentSessionDetails.logs = s.logs || [];

  // auth guard
  if (currentSessionDetails.user_id != userStore.user.id) {
    let beforeUnauthorized = router.options.history.state.back;
    if (beforeUnauthorized == undefined) {
      beforeUnauthorized = window.history.state.back;
    }
    router.push(`/dashboard/unauthorized?back=${beforeUnauthorized}`);
  }

  // collapsed/expend all session state
  const isDone = currentSessionDetails.logs.every((log) => log.collapsed == false);
  if (isDone === true) hideOrCollapsedAllLogsState.value = false;
  else hideOrCollapsedAllLogsState.value = true;

  appStore.loading = false;
});

// functions
async function getCurrentSessionDetails() {
  try {
    const res = await api.get(`/api/v1/sessions/${sid.value}`);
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
    appStore.loading = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function getUserExerciseCategories() {
  try {
    const res = await api.get(`/api/v1/exercise-categories?user_id=${userStore.user.id}`);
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
    appStore.loading = false;
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function getUserExerciseByCategoryId(ecid: number | null) {
  try {
    const res = await api.get(`/api/v1/exercises?exercise_category_id=${ecid}`);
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
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function getUserExerciseDetails(eid: number | null) {
  try {
    const res = await api.get(`/api/v1/exercises/${eid}`);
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
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

const hideOrCollapsedAllLogsState = ref<boolean | null>(null);
function hideOrCollapsedAllLogs() {
  // if it was a done session, topically everything has collapsed
  const isDone = currentSessionDetails.logs.every((log) => log.collapsed == false);
  if (isDone === true) {
    currentSessionDetails?.logs.forEach((log) => {
      log.collapsed = true;
    });
    hideOrCollapsedAllLogsState.value = true;
    return;
  }

  if (hideOrCollapsedAllLogsState.value === false) {
    currentSessionDetails?.logs.forEach((log) => {
      log.collapsed = true;
    });
    hideOrCollapsedAllLogsState.value = true;
    return;
  }

  currentSessionDetails?.logs.forEach((log) => {
    log.collapsed = false;
  });
  hideOrCollapsedAllLogsState.value = false;
}

function updateNewSessionName(recieved: { value: string }) {
  currentSessionDetails.name = recieved.value;
}

function calculateRelativeIntensity(weight: number | null, e1rm: number, nullFormat = '0') {
  return Math.floor(((weight ?? 0) / e1rm) * 100) == Infinity
    ? nullFormat
    : `${Math.floor(((weight ?? 0) / e1rm) * 100)}%`;
}

// -------------- CRUD ---------------

async function addATag() {
  try {
    const res = await api.post(`/api/v1/tags/`, {
      log_id: addATagLogId.value,
      user_id: currentSessionDetails.user_id,
      name: tagName.value,
    });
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

    if (currentSessionDetails.logs[addATagLogIndex.value!].tags) {
      currentSessionDetails.logs[addATagLogIndex.value!].tags.push(json.data[0]);
    } else {
      currentSessionDetails.logs[addATagLogIndex.value!].tags = [];
      currentSessionDetails.logs[addATagLogIndex.value!].tags.push(json.data[0]);
    }

    addATagLoading.value = false;
    clearDataAndDismissAddATagModal();
  } catch (e: any) {
    loading.value = false;
    addATagLoading.value = false;
    clearDataAndDismissAddATagModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissAddATagModal() {
  tagName.value = '';
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`add-a-tag`)!);
  modal.hide();
}

async function copyPreviousSet(currentLogIndex: number) {
  try {
    const length = currentSessionDetails.logs[currentLogIndex].sets.length - 1;
    const previousSet = currentSessionDetails.logs[currentLogIndex].sets[length];
    const validSetData = pickBy(previousSet, (value, _key) => value !== null);
    const discard = ['created_at', 'updated_at', 'deleted', 'id'];
    const data = omit(validSetData, ...discard);

    const res = await api.post(`/api/v1/sets`, data);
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

    currentSessionDetails.logs[currentLogIndex].sets.push(json.data[0]);
    currentSessionDetails.logs[currentLogIndex].duplicateSetLoading = false;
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

async function getExercisesReady() {
  getExercisesReadyLoading.value = true;
  const uec = await getUserExerciseCategories();
  chooseCategories.value = uec || [];

  await getAllUserExercises();
  getExercisesReadyLoading.value = false;
}

async function getAllUserExercises() {
  try {
    const res = await api.get(`/api/v1/exercises?user_id=${userStore.user.id}&order_by=name`);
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

    addAExerciseAllExercises.value = json.data;
  } catch (e: any) {
    appStore.loading = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function addAExercise() {
  try {
    addAExerciseLoading.value = true;

    // multi
    if (addAExerciseAllExercisesChecked.value.length) {
      const logs = {
        user_id: userStore.user.id,
        session_id: currentSessionDetails.session_id,
        logs: addAExerciseAllExercisesChecked.value.map((current) => {
          return {
            user_id: current.user_id,
            session_id: currentSessionDetails.session_id,
            name: current.name,
            exercise_id: current.id,
            collapsed: true,
          };
        }),
      };

      const res = await api.post(`/api/v1/logs/multiple`, logs);
      const json = await res.json();

      addAExerciseLoading.value = false;
      clearDataAndDismissAddAExerciseModal();

      json.data.forEach((log: LogDetails) => {
        log.sets = [];
        log.videos = [];
        // log.collapsed = true;
        currentSessionDetails.logs.push(log);
      });
    }
    // individual
    else {
      // check if exercise exist already
      if (currentSessionDetails?.logs) {
        for (const e of currentSessionDetails.logs) {
          if (e.exercise_id === chooseExerciseId.value) {
            throw new Error('Exercise already exist within current session!');
          }
        }
      }

      const [exercise] = await getUserExerciseDetails(chooseExerciseId.value);

      const logBody = {
        user_id: userStore.user.id,
        session_id: currentSessionDetails.session_id,
        name: exercise.name,
        collapsed: true,
        private: true,
        exercise_id: exercise.id,
        sets_notes_visibility: false,
      };

      const res = await api.post(`/api/v1/logs`, logBody);
      const json = await res.json();

      addAExerciseLoading.value = false;
      clearDataAndDismissAddAExerciseModal();

      const temp = json.data[0];
      temp.sets = [];
      temp.videos = [];

      currentSessionDetails.logs.push(temp);
    }
  } catch (e: any) {
    loading.value = false;
    addAExerciseLoading.value = false;
    clearDataAndDismissAddAExerciseModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissAddAExerciseModal() {
  addAExerciseAllExercisesChecked.value = [];
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`add-a-exercise`)!);
  modal.hide();
  window.setTimeout(() => {
    addAExerciseShowAllExercises.value = false;
  }, 300);
}

async function handleAddASet() {
  try {
    addASetLoading.value = true;

    const setData = {
      user_id: userStore.user.id,
      exercise_id: addASetExerciseId.value,
      session_id: currentSessionDetails.session_id,
      log_id: addASetLogId.value,
      reps: set.reps,
      weight: set.weight,
      rpe: set.rpe,
      notes: set.notes,
    };

    const validSetData = pickBy(setData, (value, _key) => value !== null);

    const res = await api.post(`/api/v1/sets`, validSetData);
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

    set.reps = null;
    set.rpe = null;
    set.notes = null;
    set.weight = null;
    addASetLogId.value = null;
    addASetLoading.value = false;
    clearDataAndDismissAddASetModal();

    currentSessionDetails.logs[addASetExerciseIndex.value!].sets.push(json.data[0]);
  } catch (e: any) {
    loading.value = false;
    addASetLoading.value = false;
    clearDataAndDismissAddASetModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissAddASetModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`add-a-set`)!);
  modal.hide();
}

function clearDataAndDismissModifyASetModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`modify-a-set`)!);
  modal.hide();
}

async function modifyASet() {
  try {
    modifyASetLoading.value = true;

    const modifyData = {
      id: set.id,
      user_id: set.user_id,
      exercise_id: set.exercise_id,
      session_id: set.session_id,
      reps: set.reps,
      weight: set.weight,
      rpe: set.rpe,
      notes: set.notes,
      log_id: set.log_id,
    };

    const validModifyData = pickBy(modifyData, (value, _key) => value !== null);

    const res = await api.patch(`/api/v1/sets/${modifyData.id}`, validModifyData);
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

    clearDataAndDismissModifyASetModal();
    modifyASetLoading.value = false;
    const current: Record<string, any> =
      currentSessionDetails.logs[set.log_index!].sets[set.set_index!];

    // update realtime sets
    for (let i in current) {
      current[i] = validModifyData[i];
    }
  } catch (e: any) {
    loading.value = false;
    modifyASetLoading.value = false;
    clearDataAndDismissModifyASetModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function deleteASet() {
  try {
    deleteASetLoading.value = true;

    const setData = {
      id: set.id,
      user_id: set.user_id,
      session_id: set.session_id,
    };

    const res = await api.delete(`/api/v1/sets/${setData.id}`, setData);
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

    deleteASetLoading.value = false;

    // remove from dom
    currentSessionDetails.logs[set.log_index!].sets = currentSessionDetails.logs[
      set.log_index!
    ].sets.filter((_s, i) => i != set.set_index);

    clearDataAndDismissModifyASetModal();
  } catch (e: any) {
    loading.value = false;
    deleteASetLoading.value = false;
    clearDataAndDismissModifyASetModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissCompleteCurrentSessionModal() {
  currentSessionDetails.end_date = null;
  const modal = bootstrap.Modal.getOrCreateInstance(
    document.getElementById(`complete-current-session`)!,
  );
  modal.hide();
}

async function handleCompleteCurrentSession() {
  try {
    // set end time and user id
    currentSessionDetails.end_date = currentSessionDetails.end_date || gainsCurrentDateTime();
    currentSessionDetails.user_id = userStore.user.id!;
    completeCurrentSessionLoading.value = true;

    // filter valid data (don't include start_date - only completing session)
    const validData = pick(currentSessionDetails, [
      'user_id',
      'name',
      'block_id',
      'end_date',
      'body_weight',
      'hours_of_sleep',
      'caffeine_intake',
      'calories_prior_session',
      'session_rpe',
      'notes',
    ]);

    // only sent back non empty data
    const nonEmpty = pickBy(validData, (value, _key) => value !== null);

    const res = await api.patch(`/api/v1/sessions/${sid.value}`, nonEmpty);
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

    completeCurrentSessionLoading.value = false;
    clearDataAndDismissCompleteCurrentSessionModal();

    router.push('/dashboard/sessions');
  } catch (e: any) {
    completeCurrentSessionLoading.value = false;
    clearDataAndDismissCompleteCurrentSessionModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function handleAddAExerciseNote() {
  try {
    addAExerciseNoteLoading.value = true;

    const data = {
      user_id: userStore.user.id,
      exercise_id: addASetExerciseId.value,
      session_id: currentSessionDetails.session_id,
      lid: addAExerciseNoteLogId.value,
      notes: set.notes,
    };

    const res = await api.patch(
      `/api/v1/exercises/${data.exercise_id}/sessions/${data.session_id}/update-exercise-note/${data.lid}`,
      data,
    );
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

    clearDataAndDismissAddAExerciseNoteModal();
    addAExerciseNoteLoading.value = false;

    currentSessionDetails.logs[addASetExerciseIndex.value!].notes = json.data[0].notes;
  } catch (e: any) {
    addAExerciseNoteLoading.value = false;
    clearDataAndDismissAddAExerciseNoteModal();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissAddAExerciseNoteModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`add-a-note`)!);
  modal.hide();
}

async function handleDeleteSession() {
  try {
    deleteCurrentSessionLoading.value = true;

    const res = await api.delete(`/api/v1/sessions/${currentSessionDetails.session_id}`, {
      user_id: userStore.user.id,
    });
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

    clearDataAndDismissDeleteSessionModal();
    deleteCurrentSessionLoading.value = false;

    router.push('/dashboard/sessions');
    appStore.showToast(`SessionID: ${json.data[0].id} has been deleted!`);
  } catch (e: any) {
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissDeleteSessionModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(
    document.getElementById('delete-current-session')!,
  );
  modal.hide();
}

function previewVideoUpload() {
  videoPreviewFileExist.value = true;
  const file = video.value!.files![0];

  videoFileSize.value = file.size;

  let reader = new FileReader();
  reader.readAsDataURL(file);
  reader.addEventListener('load', function () {
    // preview.src = reader.result;
    videoPreview.value!.src = String(reader.result);
  });
}

function connectYouTube() {
  appStore.redirect_url = route.fullPath;
  window.location.href = '/api/auth/google/youtube';
}

async function uploadAVideo() {
  try {
    if (video.value!.files!.length === 0) {
      throw new Error('Please choose a video to upload!');
    }

    uploadAVideoLoading.value = true;
    const file = video.value!.files![0];

    let formData = new FormData();
    formData.append('video', file);
    formData.append('user_id', String(userStore.user.id));
    formData.append('session_id', String(currentSessionDetails.session_id));
    formData.append('exercise_name', uploadAVideoExerciseName.value || '');

    const data = {
      method: 'POST',
      body: formData,
    };

    const res = await window.fetch(`/api/v1/logs/${uploadAVideoLogId.value}/upload-a-video`, data); // prettier-ignore
    const json = await res.json();

    if (res.status === 403 || res.status === 401) {
      userStore.logout();
      return;
    }
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      videoPreviewFileExist.value = false;
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    uploadAVideoLoading.value = false;
    clearDataAndDismissUploadAVideoModal();

    currentSessionDetails.logs[uploadAVideoLogIndex.value!].videos = [json.data[0]];

    alert.type = 'success';
    alert.msg = 'A video has been uploaded!';
    videoPreviewFileExist.value = false;
  } catch (e: any) {
    uploadAVideoLoading.value = false;
    clearDataAndDismissUploadAVideoModal();
    // the user may have taken the access to YouTube away
    userStore.checkAuthentication();
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissUploadAVideoModal() {
  videoPreviewFileExist.value = false;
  uploadAVideoLoading.value = false;
  videoFileSize.value = 0;
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('upload-a-video')!);
  modal.hide();
}

async function updateLogVisibility(log_id: number, state: boolean) {
  try {
    const res = await api.patch(`/api/v1/logs/${log_id}/update-private-state`, {
      private: state,
    });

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

async function deleteALog() {
  try {
    deleteALogLoading.value = true;

    const res = await api.delete(`/api/v1/logs/${deleteALogLogObject.value!.id}`);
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

    clearAndDismissDeleteALogModal();
    deleteALogLoading.value = false;

    currentSessionDetails.logs = currentSessionDetails.logs.filter(
      (log, _index) => log.id != deleteALogLogObject.value!.id,
    );

    alert.type = 'success';
    alert.msg = `Log for ${deleteALogLogObject.value!.name} has been deleted!`;
  } catch (e: any) {
    clearAndDismissDeleteALogModal();
    deleteALogLoading.value = false;
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearAndDismissDeleteALogModal() {
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('delete-a-log')!);
  modal.hide();
}
</script>

<template>
  <!-- loading -->
  <Loading v-if="appStore.loading" style="max-width: 540px" />

  <!-- header -->
  <SessionDetailsHeader
    :userId="currentSessionDetails.user_id"
    :sessionId="currentSessionDetails.id"
    :sessionName="currentSessionDetails.name"
    @updateSessionName="updateNewSessionName"
  />

  <!-- session details -->
  <div v-if="!appStore.loading" class="animate__animated animate__fadeIn animate__faster">
    <div class="container px-3">
      <div class="my-3 d-flex flex-column gap-3" v-auto-animate>
        <!-- alert -->
        <div v-if="alert.type" :class="`alert-${alert.type}`" class="mb-0 alert">
          <span>{{ alert.msg }}</span>
        </div>

        <!-- sessions card -->
        <div class="card p-0">
          <!-- body -->
          <div class="card-body">
            <div class="row mx-0">
              <div
                id="rpe-card"
                :class="{
                  'bg-gray': currentSessionDetails.session_rpe === null,

                  'bg-success':
                    (currentSessionDetails.session_rpe ?? 0) >= 1 &&
                    (currentSessionDetails.session_rpe ?? 0) <= 7.5,

                  'bg-danger':
                    (currentSessionDetails.session_rpe ?? 0) >= 8 &&
                    (currentSessionDetails.session_rpe ?? 0) <= 10,
                }"
                class="col-4 text-white rounded d-flex justify-content-center align-items-center border border-1 rounded"
              >
                <span>{{ currentSessionDetails.session_rpe ?? '?' }}</span>
              </div>
              <div class="col-8">
                <!-- title -->
                <span class="d-flex justify-content-between">
                  <h5 class="card-title" style="overflow: hidden !important">
                    {{ currentSessionDetails.name }}
                  </h5>

                  <!-- collapsed/expend all cards -->
                  <h5
                    v-if="currentSessionDetails.logs?.length > 1"
                    @click="hideOrCollapsedAllLogs()"
                    style="cursor: pointer; margin-right: -12px"
                  >
                    <i v-if="!hideOrCollapsedAllLogsState" class="bi bi-chevron-down"></i>
                    <i v-if="hideOrCollapsedAllLogsState" class="bi bi-chevron-up"></i>
                  </h5>
                </span>

                <!-- notes -->
                <p
                  v-if="currentSessionDetails.notes"
                  class="card-text bg-secondary bg-opacity-10 p-2 border border-1 rounded mb-2"
                >
                  <small class="fst-italic fw-light">
                    {{ currentSessionDetails.notes }}
                  </small>
                </p>

                <!-- icons group -->
                <small class="card-text card-text d-flex flex-column">
                  <!-- session id -->
                  <span>
                    <i class="bi bi-journal-text me-1"></i>Session ID:
                    <span class="fw-light">{{ currentSessionDetails.session_id }}</span>
                  </span>

                  <!-- user id -->
                  <span>
                    <i class="bi bi-person-fill me-1"></i>User ID:
                    <span class="fw-light">{{ currentSessionDetails.user_id }}</span>
                  </span>

                  <!-- sleep -->
                  <span v-if="currentSessionDetails.hours_of_sleep">
                    <font-awesome-icon icon="fa-moon " class="me-1" />Sleep:
                    <span class="fw-light">{{ currentSessionDetails.hours_of_sleep }} hrs</span>
                  </span>

                  <!-- caffeine -->
                  <span v-if="currentSessionDetails.caffeine_intake">
                    <font-awesome-icon icon="fa-mug-hot " class="me-1" />Caffeine:
                    <span class="fw-light">{{ currentSessionDetails.caffeine_intake }} mg</span>
                  </span>

                  <!-- calories_prior_session -->
                  <span v-if="currentSessionDetails.calories_prior_session">
                    <i class="bi bi-fire me-1"></i>Calories:
                    <span class="fw-light"
                      >{{ currentSessionDetails.calories_prior_session }} kcal
                    </span>
                  </span>

                  <!-- start time -->
                  <span v-if="currentSessionDetails.start_date">
                    <font-awesome-icon icon="fa-clock" class="me-1" />Start:
                    <span class="fw-light">{{
                      dayjs(currentSessionDetails.start_date).format('h:mm A')
                    }}</span>
                  </span>

                  <!-- total -->
                  <span v-if="currentSessionDetails.end_date">
                    <i class="bi bi-clock-history me-1"></i>Total:
                    <span class="fw-light">{{
                      currentSessionDetails.end_date === null
                        ? '?'
                        : dayjs(currentSessionDetails.end_date).from(
                            currentSessionDetails.start_date,
                            true,
                          )
                    }}</span>
                  </span>

                  <!-- weight -->
                  <span v-if="currentSessionDetails.body_weight">
                    <font-awesome-icon icon="fa-weight-scale " class="me-1" />Body weight:
                    <span class="fw-light">{{ currentSessionDetails.body_weight }} lbs</span>
                  </span>

                  <!-- block -->
                  <span v-if="currentSessionDetails.block_name">
                    <!-- <i class="bi bi-clipboard2-data-fill me-1"></i>Block: -->
                    <i class="bi bi-bricks me-1"></i>Block:
                    <router-link
                      :to="`/dashboard/blocks/${currentSessionDetails.block_id}`"
                      class="fw-light fst-italic link-dark"
                      >{{ currentSessionDetails.block_name }}</router-link
                    >
                  </span>
                </small>
              </div>
            </div>
          </div>

          <!-- footer -->
          <div class="card-footer">
            <span class="d-flex justify-content-between text-muted">
              <!-- left -->
              <span class="d-flex justify-content-between align-items-center gap-2">
                <!-- date -->
                <small>
                  <i class="bi bi-calendar-check me-1"></i
                  >{{ dayjs(currentSessionDetails.created_at).format('YYYY/MM/DD') }}
                </small>
              </span>

              <!-- right -->
              <span class="d-flex justify-content-between align-items-center gap-2">
                <!-- incomplete or progress -->
                <span
                  v-if="!currentSessionDetails.end_date"
                  class="fst-italic d-flex align-items-center"
                >
                  <!-- danger -->
                  <!-- prettier-ignore -->
                  <small
                    v-if="currentSessionDetails.end_date === null && dayjs(currentSessionDetails.start_date).format('YYYY/MM/DD') === today"
                    class="text-warning">
                    <font-awesome-icon icon="fa-refresh" class="me-1" /> in progress
                  </small>

                  <!-- danger -->
                  <!-- prettier-ignore -->
                  <small
                    v-if="currentSessionDetails.end_date === null && dayjs(currentSessionDetails.start_date).format('YYYY/MM/DD') < today"
                    class="text-danger">
                    <i class="bi bi-exclamation-triangle-fill text-danger"></i> incomplete
                  </small>
                </span>

                <!-- videos view -->
                <small v-if="currentSessionDetails?.logs?.some((l) => l?.videos?.length) == true">
                  <router-link
                    class="link-secondary text-decoration-none"
                    :to="`/dashboard/videos/${currentSessionDetails.session_id}`"
                  >
                    <i class="bi bi-play-circle me-1"></i>Video view
                  </router-link>
                </small>
              </span>
            </span>
          </div>
        </div>

        <!-- exercise logs -->
        <span v-for="(log, index) in currentSessionDetails.logs" :key="`key-${log.id}`">
          <div
            class="card p-0"
            :style="{
              'border-top': `${!log.private && appStore.community ? '1.8px solid #FFC008' : ''}`,
              'margin-top': `${!log.private && appStore.community ? '-.8px' : ''}`,
            }"
            v-auto-animate
          >
            <!-- individual exercises log -->
            <div class="card-body">
              <span class="m-0 p-0" v-auto-animate>
                <!-- header -->
                <span class="card-title d-flex justify-content-between align-items-center m-0 p-0">
                  <!-- left -->
                  <span class="d-flex justify-content-between align-items-center gap-2 mb-0">
                    <!-- title -->
                    <router-link
                      class="link-dark text-decoration-none underline-hover"
                      :to="`/dashboard/exercises/${log.exercise_id}`"
                    >
                      <h6 class="card-title m-0 p-0">{{ log.id }}. {{ log.name }}</h6>
                    </router-link>

                    <!-- tags -->
                    <small v-if="log.tags" class="d-flex gap-2 text-muted">
                      <small
                        v-for="(t, i) in log?.tags"
                        :key="i"
                        class="fw-light rounded d-flex px-2 tag"
                        style="background-color: #ededed"
                      >
                        {{ t.name }}
                      </small>
                    </small>

                    <!-- sets, volume, and other info -->
                    <!-- <small
                      class="fst-italic fw-light text-muted d-flex justify-content-between align-items-center gap-1"
                      v-if="currentSessionDetails.end_date && log.sets.length"
                    >
                      <small>{{ log.sets.length }} sets,</small>

                      <small>
                        {{
                          log.sets
                            .filter((s) => s.rpe >= 7 && s.reps <= 3)
                            .map((s) => calculateE1RM(s.weight ?? 0, s.rpe, s.reps ?? 0))
                            .sort()
                            .reverse()
                            .map((cur) => (cur ? `${cur} e1rm,` : ''))[0]
                        }}
                      </small>

                      <small
                        >{{
                          log.sets.reduce((prev, curr) => {
                            const vol = Number(curr.reps) * Number(curr.weight);
                            const tol = Number(prev) + Number(vol);
                            return tol;
                          }, 0)
                        }}
                        volume</small
                      >
                    </small> -->
                  </span>

                  <!-- right -->
                  <span class="d-flex justify-content-between gap-3 align-items-center">
                    <!-- show/hide button -->
                    <span
                      @click="log.collapsed = !log.collapsed"
                      class="p-0 m-0"
                      style="background: none; border: none; box-shadow: none"
                      role="button"
                      v-auto-animate
                    >
                      <i v-if="!log.collapsed" class="bi bi-chevron-down"></i>
                      <i v-if="log.collapsed" class="bi bi-chevron-up"></i>
                    </span>

                    <!-- lock a video -->
                    <!-- <span v-if="appStore.community" @click="
                      (log.private = !log.private), updateLogVisibility(log.id, log.private)
                      " style="cursor: pointer; color: #161616">
                      <span v-if="!log.private">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor"
                          class="bi bi-unlock" viewBox="0 0 16 16">
                          <path
                            d="M11 1a2 2 0 0 0-2 2v4a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h5V3a3 3 0 0 1 6 0v4a.5.5 0 0 1-1 0V3a2 2 0 0 0-2-2zM3 8a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H3z" />
                        </svg>
                      </span>

                      <span v-if="log.private">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor"
                          class="bi bi-lock" viewBox="0 0 16 16">
                          <path
                            d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM5 8h6a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                        </svg>
                      </span>
                    </span> -->

                    <!-- lift settings -->
                    <div class="dropdown">
                      <!-- setting icons -->
                      <a
                        class="link-dark"
                        role="button"
                        id="session-details-setting-button"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                        ><i class="bi bi-three-dots-vertical"></i
                      ></a>

                      <!-- setting links -->
                      <ul class="dropdown-menu dropdown-menu-end" style="min-width: fit-content">
                        <li
                          v-if="appStore.community"
                          @click="
                            ((log.private = !log.private), updateLogVisibility(log.id, log.private))
                          "
                        >
                          <button class="dropdown-item btn-sm" type="button">
                            {{ log.private ? 'Share' : 'Unshare' }}
                          </button>
                        </li>
                        <li>
                          <button
                            @click="((deleteALogLogObject = log), (deleteALogLogIndex = index))"
                            class="dropdown-item btn-sm"
                            data-bs-toggle="modal"
                            data-bs-target="#delete-a-log"
                            type="button"
                            :disabled="!!currentSessionDetails.end_date"
                          >
                            Delete
                          </button>
                        </li>
                      </ul>
                    </div>
                  </span>
                </span>

                <!-- video -->
                <div
                  v-if="log.videos?.length && log.collapsed"
                  class="card card-body p-0 m-0 pt-2 pb-1 border-0"
                >
                  <div
                    class="video-wrapper ratio ratio-16x9"
                    v-for="v in log.videos"
                    :key="`video-key-${v.id}`"
                  >
                    <iframe
                      v-if="v.youtube_embed_url"
                      :src="v.youtube_embed_url"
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

                <!-- notes -->
                <p
                  v-if="log.notes && log.collapsed"
                  class="my-2 card-text card-text bg-secondary bg-opacity-10 p-2 border border-1 rounded"
                  :class="{ 'mb-0': log?.sets?.length === 0 }"
                >
                  <small class="fst-italic fw-light">
                    {{ log.notes }}
                  </small>
                </p>

                <!-- sets -->
                <small v-if="log.sets?.length != 0 && log.collapsed">
                  <div :class="{ 'pt-2': log.notes?.length === 0 || log?.notes === null }"></div>
                  <!-- spacer if there is no notes-->
                  <div class="table-responsive">
                    <table class="table table-sm table-striped table-hover p-0 m-0">
                      <thead>
                        <tr>
                          <th class="text-center" scope="col">Rep</th>
                          <th class="text-center" scope="col"></th>
                          <th class="text-center" scope="col">Weight</th>
                          <th class="text-center" scope="col">Rpe</th>
                          <th class="text-center" scope="col">RI</th>
                          <th class="text-center" scope="col">e1RM</th>
                          <th class="text-center" scope="col">Volume</th>

                          <th v-if="log.sets_notes_visibility" class="text-start" scope="col">
                            Notes
                          </th>

                          <th class="text-center" scope="col">
                            <span @click="log.sets_notes_visibility = !log.sets_notes_visibility">
                              <i v-if="!log.sets_notes_visibility" class="bi bi bi-toggle-off"></i>
                              <i
                                v-if="log.sets_notes_visibility"
                                class="bi bi bi-toggle-on text-success"
                              ></i>
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(s, idx) in log.sets" :key="`key-${s.id}`">
                          <td class="text-center">{{ s.reps }}</td>
                          <td class="text-center text-muted">x</td>
                          <td class="text-center">{{ s.weight }}</td>
                          <td class="text-center"><span v-if="s.rpe">@</span>{{ s.rpe }}</td>

                          <!-- ri -->
                          <td class="text-center">
                            {{
                              calculateRelativeIntensity(
                                s.weight,
                                calculateE1RM(s.weight ?? 0, s.rpe, s.reps ?? 0),
                                '-',
                              )
                            }}
                          </td>

                          <!-- e1rm -->
                          <td class="text-center">
                            {{
                              `${
                                (s.rpe ?? 0) >= 7 && (s.reps ?? 0) <= 3
                                  ? calculateE1RM(s.weight ?? 0, s.rpe, s.reps ?? 0)
                                  : '-'
                              }`
                            }}
                          </td>

                          <!-- volume -->
                          <td class="text-center">{{ (s.weight ?? 0) * (s.reps ?? 0) }}</td>

                          <td
                            v-if="log.sets_notes_visibility"
                            class="text-start text-truncate text-muted fst-italic"
                          >
                            <small>{{ s.notes }}</small>
                          </td>

                          <td class="text-center">
                            <!-- modify a set button -->
                            <button
                              @click="
                                (
                                  (set.id = s.id),
                                  (set.set_index = idx),
                                  (set.log_index = index),
                                  (set.exercise_id = s.exercise_id),
                                  (set.user_id = s.user_id),
                                  (set.session_id = s.session_id),
                                  (set.reps = s.reps),
                                  (set.weight = s.weight),
                                  (set.rpe = s.rpe),
                                  (set.notes = s.notes),
                                  (set.log_id = log.id),
                                  (set.exercise_name = log.name)
                                )
                              "
                              type="button"
                              class="btn btn-sm p-0 m-0"
                              data-bs-toggle="modal"
                              data-bs-target="#modify-a-set"
                              :disabled="!!currentSessionDetails.end_date"
                            >
                              <i class="bi bi-pencil-square"></i>
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </small>
              </span>
            </div>

            <!-- debug -->
            <!-- <pre class="alert alert-danger">{{ log }}</pre> -->

            <!-- footer -->
            <div v-if="log?.collapsed" class="card-footer">
              <span class="d-flex justify-content-between gap-2">
                <!-- left -->
                <span class="d-flex justify-content-between gap-2">
                  <!-- add a set model button -->
                  <span>
                    <button
                      @click="
                        (
                          (addASetExerciseId = log.exercise_id),
                          (addASetExerciseIndex = index),
                          (addASetLogId = log.id),
                          (set.exercise_name = log.name)
                        )
                      "
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      data-bs-toggle="modal"
                      data-bs-target="#add-a-set"
                      :disabled="!!currentSessionDetails.end_date"
                    >
                      <i class="bi bi-plus-circle"></i>
                    </button>
                  </span>

                  <!-- duplicate previous set -->
                  <span>
                    <button
                      @click="((log.duplicateSetLoading = true), copyPreviousSet(index))"
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      :disabled="
                        log.sets?.length === 0 ||
                        !!currentSessionDetails.end_date ||
                        log?.duplicateSetLoading
                      "
                    >
                      <span
                        v-if="log?.duplicateSetLoading"
                        class="spinner-border spinner-border-sm p-0 m-0"
                        role="status"
                      ></span>
                      <i v-if="!log?.duplicateSetLoading" class="bi bi-clipboard-check"></i>
                    </button>
                  </span>

                  <!-- add exercise notes -->
                  <span>
                    <button
                      @click="
                        (
                          (addASetExerciseId = log.exercise_id),
                          (addASetExerciseIndex = index),
                          (addAExerciseNoteLogId = log.id),
                          (set.exercise_name = log.name),
                          (set.notes = log.notes)
                        )
                      "
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      data-bs-toggle="modal"
                      data-bs-target="#add-a-note"
                      :disabled="!!currentSessionDetails.end_date"
                    >
                      <i class="bi bi-pencil-square"></i>
                    </button>
                  </span>

                  <!-- add a video group -->
                  <span>
                    <button
                      @click="
                        (
                          (uploadAVideoLogId = log.id),
                          (uploadAVideoExerciseName = log.name),
                          (uploadAVideoLogIndex = index)
                        )
                      "
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      data-bs-toggle="modal"
                      data-bs-target="#upload-a-video"
                      :disabled="!!log.videos?.length || !!currentSessionDetails.end_date"
                    >
                      <i class="bi bi-play-circle"></i>
                    </button>
                  </span>

                  <!-- add a tag -->
                  <span>
                    <button
                      @click="
                        (
                          (addATagLogId = log.id),
                          (set.exercise_name = log.name),
                          (addATagLogIndex = index)
                        )
                      "
                      type="button"
                      class="btn btn-sm btn-outline-dark"
                      data-bs-toggle="modal"
                      data-bs-target="#add-a-tag"
                      :disabled="!!currentSessionDetails.end_date"
                    >
                      <i class="bi bi-tags"></i>
                    </button>
                  </span>
                </span>

                <!-- right -->
                <span class="d-flex justify-content-between gap-2">
                  <!-- open video on YouTube -->
                  <a
                    v-if="log?.videos?.[0]?.youtube_url"
                    :href="log?.videos[0]?.youtube_url"
                    target="_blank"
                    class="btn btn-sm btn-outline-dark"
                  >
                    <i class="bi bi-youtube"></i>
                  </a>

                  <!-- history -->
                  <button
                    @click="router.push(`/dashboard/exercises/${log.exercise_id}`)"
                    class="btn btn-sm btn-outline-dark"
                    type="button"
                  >
                    <i class="bi bi-graph-up-arrow"></i>
                  </button>
                </span>
              </span>
            </div>
          </div>
        </span>

        <!-- add a exercise button -->
        <div v-if="!currentSessionDetails.end_date" class="border">
          <!-- model button -->
          <button
            @click="getExercisesReady"
            type="button"
            class="btn btn-dark w-100"
            data-bs-toggle="modal"
            data-bs-target="#add-a-exercise"
            :disabled="loading || !!currentSessionDetails.end_date"
          >
            Add a exercise
          </button>
        </div>

        <!-- cancel or compte session -->
        <div class="btn-group" role="group">
          <!-- delete current session -->
          <button
            :disabled="loading"
            type="button"
            class="btn btn-danger"
            data-bs-toggle="modal"
            data-bs-target="#delete-current-session"
          >
            <span v-if="currentSessionDetails.end_date">Delete</span>
            <span v-if="!currentSessionDetails.end_date">Cancel</span>
          </button>

          <!-- complete current session button -->
          <button
            v-if="!currentSessionDetails.end_date"
            @click="currentSessionDetails.end_date = gainsCurrentDateTime()"
            data-bs-toggle="modal"
            data-bs-target="#complete-current-session"
            type="button"
            class="btn btn-success"
            :disabled="
              loading || (!currentSessionDetails.logs?.length && addASetExerciseId == null)
            "
          >
            <span v-if="!loading">Complete </span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- ---------------------------------------- MODAL BELOW --------------------------------------------------- -->

  <!-- add a exercise -->
  <form
    @submit.prevent="addAExercise()"
    class="modal fade px-2 py-5"
    id="add-a-exercise"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <!-- header -->
        <div class="modal-header">
          <!-- title -->
          <h5 class="modal-title">
            <span> Add a exercise for </span>
            <span class="fw-light"> {{ currentSessionDetails.name }}</span>
          </h5>

          <!-- close button -->
          <button
            @click="clearDataAndDismissAddAExerciseModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
            :disabled="addAExerciseLoading"
          ></button>
        </div>

        <div
          v-if="getExercisesReadyLoading"
          class="d-flex justify-content-center align-items-center modal-body"
          style="height: 100px"
        >
          <InsideLoading />
        </div>

        <!-- body -->
        <div v-if="!getExercisesReadyLoading" class="modal-body">
          <!-- alert -->
          <div v-if="!chooseCategories.length" class="mb-3">
            <div class="alert alert-warning p-2">
              <small
                >Exercise categories must be defined before being able to add new exercises.
                <router-link
                  @click="clearDataAndDismissAddAExerciseModal()"
                  class="alert-link"
                  to="/dashboard/sessions/categories?model=true"
                  >Click here!</router-link
                >
                to add exercise categories!
              </small>
            </div>
          </div>

          <!-- selected exercises name -->
          <div
            v-if="addAExerciseAllExercisesChecked.length"
            class="d-flex justify-content-center flex-wrap gap-1 mb-3"
          >
            <div
              class="badge bg-secondary text-white"
              v-for="(ex, i) in addAExerciseAllExercisesChecked"
              :key="i"
            >
              {{ ex.name }}
            </div>

            <!-- debug -->
            <!-- <pre class="alert alert-danger">{{ addAExerciseAllExercisesChecked }}</pre>
            <pre class="alert alert-success">{{ currentSessionDetails?.logs }}</pre> -->
          </div>

          <!-- Disable/Enable selection -->
          <div class="form-check form-switch mb-3">
            <input
              @click="
                addAExerciseAllExercisesChecked.length
                  ? (addAExerciseAllExercisesChecked = [])
                  : null
              "
              class="form-check-input"
              type="checkbox"
              role="switch"
              id="complete-current-session-show-hide-button"
              v-model="addAExerciseShowAllExercises"
              :disabled="addAExerciseLoading"
            />
            <label class="form-check-label" for="complete-current-session-show-hide-button">
              <span v-if="addAExerciseShowAllExercises">Disable</span>
              <span v-else>Enable</span>
              <span> individual selection</span>
            </label>
          </div>

          <!-- multi exercises -->
          <span v-if="!addAExerciseShowAllExercises">
            <!-- label container -->
            <span class="d-flex gap-1">
              <!-- label -->
              <label for="allExercises" class="form-label">Available exercises</label>

              <!-- add more -->
              <router-link
                @click="clearDataAndDismissAddAExerciseModal()"
                class="alert-link link-secondary"
                to="/dashboard/sessions/exercises?model=true"
              >
                <span class="fw-light fst-italic" style="font-size: 0.8rem !important"
                  >Add more</span
                >
              </router-link>
            </span>

            <!-- debug -->
            <!-- <pre>{{ currentSessionDetails?.logs?.map((cur => cur.exercise_id)) }}</pre> -->

            <!-- container -->
            <div
              id="available-exercises"
              class="rounded border border-1 p-2"
              style="max-height: 300px; overflow-y: auto; background-color: #f7f6f3"
            >
              <span v-for="category in addAExerciseAllExercises" :key="category.id">
                <!-- category name -->
                <span class="fw-bold">{{ category.category_name }}</span>

                <!-- list of exercises name -->
                <div class="form-check" v-for="exercise in category.exercises" :key="exercise.id">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    :value="exercise"
                    :id="exercise.name"
                    :disabled="
                      currentSessionDetails?.logs
                        ?.map((cur) => cur.exercise_id)
                        .includes(exercise.id)
                    "
                    v-model="addAExerciseAllExercisesChecked"
                  />
                  <label
                    class="form-check-label"
                    :class="{
                      strike: currentSessionDetails?.logs
                        ?.map((cur) => cur.exercise_id)
                        .includes(exercise.id),
                    }"
                    :for="exercise.name"
                    ><span> {{ exercise.name }}</span>
                  </label>
                </div>
              </span>
            </div>
          </span>

          <!-- individual exercise selection -->
          <span v-else>
            <!-- exercise category name -->
            <div class="mb-3">
              <span class="d-flex gap-1">
                <label for="session-details-exercise-category-name" class="form-label"
                  >Exercise category name*</label
                >
                <router-link
                  @click="clearDataAndDismissAddAExerciseModal()"
                  class="alert-link link-secondary"
                  to="/dashboard/sessions/categories?model=true"
                >
                  <span class="fw-light fst-italic" style="font-size: 0.8rem !important"
                    >Add more</span
                  >
                </router-link>
              </span>
              <select
                id="session-details-exercise-category-name"
                class="form-control form-select form-select-sm"
                v-model="chooseExerciseCategoryId"
                :disabled="loading || chooseCategories.length === 0"
                required
              >
                <option value="" selected disabled>Select a exercise category!</option>
                <option
                  v-for="category in chooseCategories"
                  :value="category.id"
                  :key="`key-${category.id}`"
                >
                  {{ category.name }}
                </option>
              </select>
            </div>

            <!-- lift -->
            <div class="mb-3">
              <!-- add more -->
              <span class="d-flex gap-1">
                <label for="session-details-select-exercise" class="form-label"
                  >Exercise name*</label
                >
                <router-link
                  @click="clearDataAndDismissAddAExerciseModal()"
                  class="alert-link link-secondary"
                  to="/dashboard/sessions/exercises?model=true"
                >
                  <span class="fw-light fst-italic" style="font-size: 0.8rem !important"
                    >Add more</span
                  >
                </router-link>
              </span>

              <!-- list -->
              <select
                id="session-details-select-exercise"
                class="form-control form-select form-select-sm"
                v-model="chooseExerciseId"
                :disabled="!chooseExerciseCategoryId || chooseExercises.length === 0"
                required
              >
                <option
                  v-for="exercise in chooseExercises"
                  :value="exercise.id"
                  :key="`key-${exercise.id}`"
                  :disabled="
                    currentSessionDetails?.logs?.map((cur) => cur.exercise_id).includes(exercise.id)
                  "
                >
                  {{ exercise.name }} {{ exercise.id }}
                </option>
              </select>
            </div>
          </span>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- clear -->
          <button
            v-if="!addAExerciseShowAllExercises || addAExerciseLoading"
            @click="addAExerciseAllExercisesChecked = []"
            type="reset"
            class="btn btn-outline-dark"
          >
            Clear
          </button>

          <!-- cancel -->
          <button
            @click="clearDataAndDismissAddAExerciseModal()"
            type="button"
            v-if="!addAExerciseLoading"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- add -->
          <button
            type="submit"
            class="btn btn-dark"
            :disabled="
              addAExerciseLoading ||
              (addAExerciseShowAllExercises &&
                (!chooseExerciseId || !addAExerciseAllExercisesChecked)) ||
              (!addAExerciseShowAllExercises && addAExerciseAllExercisesChecked.length === 0)
            "
          >
            <!-- <button type="submit" class="btn btn-success" :disabled="addAExerciseLoading"> -->
            <div v-if="addAExerciseLoading" class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
            <span v-if="!addAExerciseLoading"> Submit </span>
            <span v-if="addAExerciseLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- delete a log -->
  <form
    @submit.prevent="deleteALog()"
    class="modal fade px-2 py-5"
    id="delete-a-log"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <!-- content -->
      <div class="modal-content">
        <!-- header -->
        <div class="modal-header">
          <h5 class="modal-title">
            <span> Log </span>
            <span class="fw-light"> id: {{ deleteALogLogObject?.id }}</span>
          </h5>
          <button
            @click="clearAndDismissDeleteALogModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
            :disabled="deleteALogLoading"
          ></button>
        </div>

        <!-- body -->
        <div class="modal-body">
          <p class="mb-0 pb-0 text-center">
            Are you sure you want to delete
            <span class="badge bg-secondary text-white">{{ deleteALogLogObject?.name }}</span>
            ?
          </p>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- cancel -->
          <button
            @click="clearAndDismissDeleteALogModal()"
            v-if="!deleteALogLoading"
            type="reset"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- confirm -->
          <button type="submit" class="btn btn-dark" :disabled="deleteALogLoading">
            <div v-if="deleteALogLoading" class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>

            <span v-if="!deleteALogLoading"> Confirm </span>
            <span v-if="deleteALogLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- delete current session modal -->
  <form
    @submit.prevent="handleDeleteSession()"
    class="modal fade px-2 py-5"
    id="delete-current-session"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <span v-if="!currentSessionDetails.end_date"> Cancel </span>
            <span v-if="currentSessionDetails.end_date"> Delete </span>
            <span class="fw-light"> session id: {{ currentSessionDetails.id }}</span>
          </h5>
          <button
            @click="clearDataAndDismissDeleteSessionModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body">
          <p class="mb-0 pb-0 text-center">
            Are you sure you want to
            <span v-if="!currentSessionDetails.end_date"> cancel </span>
            <span v-if="currentSessionDetails.end_date"> delete </span>
            <span class="badge bg-secondary text-white">{{ currentSessionDetails.name }}</span>
            ?
          </p>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- cancel -->
          <button
            @click="clearDataAndDismissDeleteSessionModal()"
            v-if="!deleteCurrentSessionLoading"
            type="reset"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- confirm -->
          <button type="submit" class="btn btn-dark" :disabled="deleteCurrentSessionLoading">
            <div
              v-if="deleteCurrentSessionLoading"
              class="spinner-border spinner-border-sm"
              role="status"
            >
              <span class="visually-hidden">Loading...</span>
            </div>

            <span v-if="!deleteCurrentSessionLoading"> Confirm </span>
            <span v-if="deleteCurrentSessionLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- add a exercise note modal -->
  <form
    @submit.prevent="handleAddAExerciseNote()"
    class="modal fade px-1 pt-5"
    id="add-a-note"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <span>Add a note for </span>
            <span class="fw-light"> {{ set.exercise_name }}</span>
          </h5>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body">
          <!-- note -->
          <div class="mb-3">
            <label class="form-label">Note</label>
            <textarea
              v-model.trim="set.notes"
              class="form-control form-control-sm"
              id="notes-id"
              rows="3"
              :disabled="addAExerciseNoteLoading"
            ></textarea>
          </div>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- clear -->
          <button v-if="!addAExerciseNoteLoading" type="reset" class="btn btn-outline-dark">
            Clear
          </button>

          <!-- cancel -->
          <button
            @click="clearDataAndDismissAddAExerciseNoteModal()"
            v-if="!addAExerciseNoteLoading"
            type="reset"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- add -->
          <button type="submit" class="btn btn-dark" :disabled="addAExerciseNoteLoading">
            <div
              v-if="addAExerciseNoteLoading"
              class="spinner-border spinner-border-sm"
              role="status"
            >
              <span class="visually-hidden">Loading...</span>
            </div>
            <span v-if="!addAExerciseNoteLoading"> Submit </span>
            <span v-if="addAExerciseNoteLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- add a tag -->
  <form
    @submit.prevent="addATag()"
    class="modal fade px-1 pt-5"
    id="add-a-tag"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <span>Add a note for </span>
            <span class="fw-light"> {{ set.exercise_name }}</span>
          </h5>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body">
          <!-- tag -->
          <div class="mb-3">
            <label class="form-label">Tag</label>
            <textarea
              v-model.trim="tagName"
              class="form-control form-control-sm"
              id="tag-id"
              rows="1"
              :disabled="addATagLoading"
            ></textarea>
          </div>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- clear -->
          <button v-if="!addATagLoading" type="reset" class="btn btn-outline-dark">Clear</button>

          <!-- cancel -->
          <button
            @click="clearDataAndDismissAddATagModal()"
            v-if="!addATagLoading"
            type="reset"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- add -->
          <button type="submit" class="btn btn-dark" :disabled="addATagLoading">
            <div v-if="addATagLoading" class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
            <span v-if="!addATagLoading"> Submit </span>
            <span v-if="addATagLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- complete current session modal -->
  <form
    @submit.prevent="handleCompleteCurrentSession()"
    class="modal fade px-2 py-5"
    id="complete-current-session"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <span> Complete </span>
            <span class="fw-light"> {{ currentSessionDetails.name }}</span>
          </h5>
          <button
            @click="clearDataAndDismissCompleteCurrentSessionModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body" v-auto-animate>
          <!-- session rpe -->
          <div class="mb-3">
            <label for="complete-current-session-session-rpe" class="form-label"
              >Session rpe*</label
            >
            <input
              v-model="currentSessionDetails.session_rpe"
              id="complete-current-session-session-rpe"
              class="form-control form-control-sm"
              type="number"
              min="1"
              max="10"
              step=".5"
              inputmode="numeric"
              pattern="[1-10]*"
              required
              :disabled="completeCurrentSessionLoading"
            />
          </div>

          <!-- End time -->
          <div class="mb-3">
            <label for="complete-current-session-end-date" class="form-label">End time*</label>
            <input
              v-model="currentSessionDetails.end_date"
              id="complete-current-session-end-date"
              class="form-control form-control-sm"
              type="datetime-local"
              required
              :disabled="completeCurrentSessionLoading"
            />
          </div>

          <!-- show/hide button -->
          <div class="form-check form-switch mb-3">
            <input
              class="form-check-input"
              type="checkbox"
              role="switch"
              id="complete-current-session-show-hide-button-toggle"
              v-model="completeCurrentSessionShowHideOtherFields"
              :disabled="completeCurrentSessionLoading"
            />
            <label class="form-check-label" for="complete-current-session-show-hide-button-toggle">
              <span v-if="completeCurrentSessionShowHideOtherFields">Hide</span>
              <span v-else>Show</span>
              <span> other fields</span>
            </label>
          </div>

          <span v-if="completeCurrentSessionShowHideOtherFields">
            <div class="row mb-3">
              <!-- bodyweight  -->
              <div class="col-6">
                <label for="complete-current-session-bodyweight" class="form-label"
                  >Bodyweight</label
                >
                <input
                  v-model="currentSessionDetails.body_weight"
                  id="complete-current-session-bodyweight"
                  class="form-control form-control-sm"
                  min="1"
                  inputmode="numeric"
                  pattern="[1-10]*"
                  type="number"
                  :disabled="completeCurrentSessionLoading"
                />
              </div>

              <!-- hours of sleep  -->
              <div class="col-6">
                <label for="complete-current-session-sleep" class="form-label"
                  >Hours of sleep</label
                >
                <input
                  v-model="currentSessionDetails.hours_of_sleep"
                  id="complete-current-session-sleep"
                  class="form-control form-control-sm"
                  min="1"
                  max="24"
                  type="number"
                  inputmode="numeric"
                  pattern="[1-10]*"
                  :disabled="completeCurrentSessionLoading"
                />
              </div>
            </div>

            <div class="row mb-3">
              <!-- calories prior -->
              <div class="col-6">
                <label for="complete-current-session-calories_prior_session" class="form-label"
                  >Calories
                </label>
                <input
                  v-model="currentSessionDetails.calories_prior_session"
                  id="complete-current-session-calories_prior_session"
                  class="form-control form-control-sm"
                  min="1"
                  type="number"
                  inputmode="numeric"
                  pattern="[1-10000]*"
                  :disabled="completeCurrentSessionLoading"
                />
              </div>

              <!-- caffeine intake -->
              <div class="col-6">
                <label for="complete-current-session-caffeine-intake" class="form-label"
                  >Caffeine</label
                >
                <input
                  v-model="currentSessionDetails.caffeine_intake"
                  id="complete-current-session-caffeine-intake"
                  class="form-control form-control-sm"
                  min="1"
                  type="number"
                  inputmode="numeric"
                  pattern="[1-10000]*"
                  :disabled="completeCurrentSessionLoading"
                />
              </div>
            </div>

            <!-- notes -->
            <div v-if="completeCurrentSessionShowHideOtherFields" class="mb-2">
              <label for="complete-current-session-notes" class="form-label">Notes</label>
              <textarea
                v-model="currentSessionDetails.notes"
                class="form-control form-control-sm"
                id="complete-current-session-notes"
                rows="3"
                :disabled="completeCurrentSessionLoading"
              ></textarea>
            </div>
          </span>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- cancel -->
          <button
            @click="clearDataAndDismissCompleteCurrentSessionModal()"
            v-if="!completeCurrentSessionLoading"
            type="reset"
            class="btn btn-outline-secondary"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- submit -->
          <button
            type="submit"
            class="btn btn-dark"
            :disabled="
              completeCurrentSessionLoading ||
              currentSessionDetails.session_rpe === null ||
              currentSessionDetails.end_date === ''
            "
          >
            <div
              v-if="completeCurrentSessionLoading"
              class="spinner-border spinner-border-sm"
              role="status"
            >
              <span class="visually-hidden">Loading...</span>
            </div>

            <span v-if="!completeCurrentSessionLoading"> Confirm </span>
            <span v-if="completeCurrentSessionLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- add a set modal -->
  <form
    @submit.prevent="handleAddASet()"
    class="modal fade px-1 pt-5"
    id="add-a-set"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <!-- header -->
        <div class="modal-header">
          <h5 class="modal-title">
            <span> Add a set for </span>
            <span class="fw-light">{{ uploadAVideoExerciseName }}</span>
          </h5>
          <button
            type="button"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>

        <!-- body -->
        <div class="modal-body" v-auto-animate>
          <div class="row mb-3">
            <!-- reps -->
            <div class="col-4">
              <label for="rep" class="form-label">Rep*</label>
              <input
                v-model.number="set.reps"
                id="rep"
                class="form-control form-control-sm"
                min="1"
                max="30"
                step="1"
                type="number"
                inputmode="numeric"
                pattern="[1-9]*"
                required
                :disabled="addASetLoading"
              />
            </div>

            <!-- weight -->
            <div class="col-4">
              <label for="weight" class="form-label">Weight*</label>
              <input
                v-model.number="set.weight"
                id="weight"
                class="form-control form-control-sm"
                type="number"
                inputmode="numeric"
                pattern="[1-9]*"
                min="1"
                required
                :disabled="addASetLoading || !set.reps"
              />
            </div>

            <!-- rpe -->
            <div class="col-4">
              <label for="rpe" class="form-label">Rpe</label>
              <input
                v-model.number="set.rpe"
                id="rpe"
                class="form-control form-control-sm"
                min="1"
                step=".5"
                max="10"
                inputmode="numeric"
                pattern="[1-10]*"
                type="number"
                :disabled="addASetLoading || !set.weight"
              />
            </div>
          </div>

          <!-- show/hide button for note -->
          <div class="form-check form-switch mb-3">
            <input
              v-model="addASetEnableDisableOtherFields"
              class="form-check-input"
              type="checkbox"
              role="switch"
              id="add-a-set-enable-disable-note-button"
              :disabled="addASetLoading || !set.reps || !set.weight"
            />
            <label class="form-check-label" for="add-a-set-enable-disable-note-button">
              <span v-if="!addASetEnableDisableOtherFields">Enable</span>
              <span v-if="addASetEnableDisableOtherFields">Disable</span>
              <span> other fields</span>
            </label>
          </div>

          <!-- note -->
          <div v-if="addASetEnableDisableOtherFields" class="mb-3">
            <label class="form-label">Set note</label>
            <textarea
              v-model.trim="set.notes"
              class="form-control form-control-sm"
              id="notes-id"
              rows="3"
              :disabled="addASetLoading"
            ></textarea>
          </div>
        </div>

        <!-- footer -->
        <div class="modal-footer">
          <!-- clear -->
          <button v-if="!addASetLoading" type="reset" class="btn btn-outline-dark">Clear</button>

          <!-- btn -->

          <!-- cancel -->
          <button
            @click="clearDataAndDismissAddASetModal()"
            v-if="!addASetLoading"
            type="reset"
            class="btn btn-outline-dark"
            data-bs-dismiss="modal"
          >
            Cancel
          </button>

          <!-- add -->
          <button
            type="submit"
            class="btn btn-dark"
            :disabled="addASetLoading || !set.reps || !set.weight"
          >
            <div v-if="addASetLoading" class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
            <span v-if="!addASetLoading"> Submit </span>
            <span v-if="addASetLoading"> Loading... </span>
          </button>
        </div>
      </div>
    </div>
  </form>

  <!-- modify a set modal -->
  <form
    @submit.prevent="modifyASet()"
    class="modal fade px-1 pt-5"
    id="modify-a-set"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">
            <span> Modify set id {{ set.id }} for </span>
            <span class="fw-light">{{ uploadAVideoExerciseName }}</span>
          </h5>
          <button
            @click="clearDataAndDismissModifyASetModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
          ></button>
        </div>
        <div class="modal-body" v-auto-animate>
          <div class="row mb-3">
            <!-- reps -->
            <div class="col-4">
              <label for="modify-rep" class="form-label">Rep*</label>
              <input
                v-model.number="set.reps"
                id="modify-rep"
                class="form-control form-control-sm"
                min="1"
                max="30"
                step="1"
                type="number"
                inputmode="numeric"
                pattern="[1-9]*"
                required
                :disabled="addASetLoading"
              />
            </div>

            <!-- weight -->
            <div class="col-4">
              <label for="modify-weight" class="form-label">Weight*</label>
              <input
                v-model.number="set.weight"
                id="modify-weight"
                class="form-control form-control-sm"
                type="number"
                inputmode="numeric"
                pattern="[1-9]*"
                min="1"
                required
                :disabled="addASetLoading"
              />
            </div>

            <!-- rpe -->
            <div class="col-4">
              <label for="modify-rpe" class="form-label">Rpe</label>
              <input
                v-model.number="set.rpe"
                id="modify-rpe"
                class="form-control form-control-sm"
                min="1"
                step=".5"
                max="10"
                inputmode="numeric"
                pattern="[1-10]*"
                type="number"
                :disabled="addASetLoading"
              />
            </div>
          </div>

          <!-- show/hide button for note -->
          <div class="form-check form-switch mb-3">
            <input
              v-model="modifyASetEnableDisableOtherFields"
              class="form-check-input"
              type="checkbox"
              role="switch"
              id="modify-a-set-enable-disable-note-button"
            />
            <label class="form-check-label" for="add-a-set-enable-disable-note-button">
              <span v-if="!modifyASetEnableDisableOtherFields">Enable</span>
              <span v-if="modifyASetEnableDisableOtherFields">Disable</span>
              <span> other fields</span>
            </label>
          </div>

          <!-- note -->
          <div v-if="modifyASetEnableDisableOtherFields" class="mb-3">
            <label for="modify-notes-id" class="form-label">Set note</label>
            <textarea
              v-model.trim="set.notes"
              class="form-control form-control-sm"
              id="modify-notes-id"
              rows="3"
              :disabled="modifyASetLoading"
            ></textarea>
          </div>
        </div>

        <!-- footer -->
        <div class="modal-footer d-flex justify-content-between">
          <!-- delete -->
          <button
            v-if="!modifyASetLoading"
            @click="deleteASet()"
            type="button"
            class="btn btn-outline-dark"
            :disabled="deleteASetLoading"
          >
            <div v-if="deleteASetLoading" class="spinner-border spinner-border-sm" role="status">
              <span class="visually-hidden">Deleting...</span>
            </div>
            <span v-if="!deleteASetLoading"> Delete </span>
            <span v-if="deleteASetLoading"> Deleting... </span>
          </button>

          <!-- btn -->
          <!-- clear -->
          <div class="d-flex gap-2">
            <button
              v-if="!modifyASetLoading && !deleteASetLoading"
              type="reset"
              class="btn btn-outline-dark"
            >
              Clear
            </button>

            <!-- cancel -->
            <button
              v-if="!modifyASetLoading && !deleteASetLoading"
              @click="clearDataAndDismissModifyASetModal()"
              type="reset"
              class="btn btn-outline-dark"
              data-bs-dismiss="modal"
            >
              Cancel
            </button>

            <!-- modify -->
            <button
              v-if="!deleteASetLoading"
              type="submit"
              class="btn btn-dark"
              :disabled="modifyASetLoading"
            >
              <div v-if="modifyASetLoading" class="spinner-border spinner-border-sm" role="status">
                <span class="visually-hidden"> Updating...</span>
              </div>
              <span v-if="!modifyASetLoading"> Update </span>
              <span v-if="modifyASetLoading"> Updating... </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </form>

  <!-- upload a video modal -->
  <form
    @submit.prevent="uploadAVideo()"
    class="modal fade px-2 py-5"
    id="upload-a-video"
    data-bs-backdrop="static"
    data-bs-keyboard="false"
    tabindex="-1"
  >
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
      <div class="modal-content">
        <!-- header -->
        <div class="modal-header">
          <h5 class="modal-title">
            <span> Upload a video for </span>
            <span class="fw-light">{{ uploadAVideoExerciseName }}</span>
          </h5>
          <button
            @click="clearDataAndDismissUploadAVideoModal()"
            type="reset"
            class="btn-close"
            data-bs-dismiss="modal"
            aria-label="Close"
            :disabled="uploadAVideoLoading"
          ></button>
        </div>

        <!-- connect youtube first -->
        <div v-if="userStore.youtubeConnected === false" class="modal-body text-center">
          <p>Videos are uploaded to your own YouTube channel as unlisted videos.</p>
          <button type="button" class="btn btn-dark" @click="connectYouTube()">
            <i class="bi bi-youtube"></i> Connect YouTube
          </button>
        </div>

        <!-- body -->
        <div v-else class="modal-body text-center" v-auto-animate>
          <div class="video-wrapper mb-3" v-if="videoPreviewFileExist">
            <video
              id="video-preview"
              ref="videoPreview"
              class="video"
              controls
              playsinline
              muted
            ></video>
          </div>

          <!-- click here to chose video -->
          <div>
            <input
              ref="video"
              class="form-control"
              id="video"
              type="file"
              accept="video/*"
              @change="previewVideoUpload()"
              hidden
            />

            <div
              @click="video?.click()"
              class="alert d-flex flex-column gap-1 m-0 p-0 py-3 my-1"
              :class="{
                'alert-danger': videoFileSize > 10000000,
                'alert-success': videoFileSize && videoFileSize < 10000000,
                'alert-primary': !videoFileSize,
              }"
              role="button"
              v-if="!uploadAVideoLoading"
            >
              <span v-if="videoFileSize">
                <i v-if="videoFileSize > 10000000" class="bi bi-exclamation-triangle-fill"></i>
                <i v-else-if="videoFileSize < 10000000" class="bi bi-check-circle-fill"></i>
              </span>
              <span v-else>
                <i class="bi bi-cloud-arrow-up-fill"></i>
              </span>

              <span v-if="videoFileSize > 10000000">
                Your video is more than 10 MB. Click here to choose another video!</span
              >
              <span v-else> Click here to choose video! </span>
            </div>
          </div>
        </div>

        <!-- footer -->
        <div
          v-if="userStore.youtubeConnected !== false"
          class="modal-footer d-flex justify-content-between align-content-center"
        >
          <!-- details -->
          <small>
            <span v-if="videoFileSize">
              <span :class="{ 'text-danger fw-bold': videoFileSize > 10000000 }">
                {{ filesize(videoFileSize) }}
              </span>
              <span> / 10 MB (MAX) </span>
            </span>
          </small>

          <!-- buttons -->
          <span class="d-flex justify-content-between gap-2">
            <!-- cancel -->
            <button
              @click="clearDataAndDismissUploadAVideoModal()"
              v-if="!uploadAVideoLoading"
              type="reset"
              class="btn btn-outline-dark"
              data-bs-dismiss="modal"
            >
              Cancel
            </button>

            <!-- confirm -->
            <button
              type="submit"
              class="btn btn-dark"
              :disabled="uploadAVideoLoading || videoFileSize > 10000000 || !videoFileSize"
            >
              <div
                v-if="uploadAVideoLoading"
                class="spinner-border spinner-border-sm"
                role="status"
              >
                <span class="visually-hidden">Loading...</span>
              </div>

              <span v-if="!uploadAVideoLoading"> Confirm </span>
              <span v-if="uploadAVideoLoading"> Loading... </span>
            </button>
          </span>
        </div>
      </div>
    </div>
  </form>
</template>

<style scoped>
.dropdown-item {
  padding: 0.25rem 1rem;
}
.dropdown-item:hover {
  background: #6c757d;
  color: white !important;
}
.dropdown-item.active,
.dropdown-item:active {
  background: #212529;
  color: white !important;
}

.strike {
  text-decoration: line-through;
}

.video-wrapper {
  aspect-ratio: 4/4;
  width: auto;
  height: auto;
  overflow: hidden;
}

.video {
  height: 100%;
  width: 100%;
  object-fit: cover;
}

.bg-gray {
  background: #f0f1f2;
  color: black !important;
}

video::-webkit-media-controls {
  visibility: hidden;
}

video::-webkit-media-controls-enclosure {
  visibility: visible;
}

.underline-hover:hover {
  text-decoration: underline !important;
}

.tag:hover {
  background-color: #dadada !important;
  cursor: pointer !important;
}

.btn-secondary {
  color: #fff;
  background-color: #6c757d;
  border-color: #6c757d;
}

.btn-secondary:hover {
  color: #fff;
  background-color: #5a6268;
  border-color: #545b62;
}
</style>
