<template>
  <div class="note-detail-root">
    <!-- Top blue header bar: sticky dashboard -->
    <div class="header-bar">
      <div class="toolbar-group">
        <button @click.prevent="format('bold')" title="Bold" class="format-btn"><b>B</b></button>
        <button @click.prevent="format('italic')" title="Italic" class="format-btn"><i>I</i></button>
        <input type="color" v-model="color" @input="applyColor" title="Màu chữ" class="color-btn" />
      </div>
    </div>

    <div class="main-content">
      <div class="tags-row">
        <div class="tag-chips">
          <button
            v-for="tag in tags"
            :key="tag"
            :class="['tag-chip', { active: selectedTags.includes(tag) }]"
            @click="toggleTag(tag)"
            type="button"
          >
            {{ tag }}
          </button>
        </div>
      </div>
      <div class="add-tag">
        <input v-model="newTag" @keyup.enter.prevent="addNewTag" placeholder="Thêm tag mới" />
        <button @click="addNewTag" type="button">+ Tag</button>
      </div>

      <input
        class="note-title"
        v-model="title"
        placeholder="Note Title"
      />

      <div class="editor-area">
        <div
          class="editor"
          ref="editorRef"
          contenteditable="true"
          @input="onEditorInput"
          @paste="onPaste"
          aria-label="Editor nội dung ghi chú"
        ></div>
      </div>

      <div class="actions-row">
        <button class="save-btn" @click="saveNote">Lưu</button>
        <button class="delete-btn" v-if="noteId && note" @click="deleteCurrentNote">Xóa</button>
        <button class="back-btn" @click="goBack">← Quay lại</button>
      </div>

      <div class="meta" v-if="noteId && note">
        <small>Created: {{ formatDate(note.createdAt) }}</small>
        <small>Updated: {{ formatDate(note.updatedAt) }}</small>
      </div>
      <div class="helper-row">
        <small class="hint">Bạn có thể chọn text và nhấn B / I hoặc dùng toolbar để format. Nội dung được lưu dưới dạng HTML.</small>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import {
  getAllTags,
  getAllNotes,
  addTag as dbAddTag,
  addNote as dbAddNote,
  updateNote as dbUpdateNote,
  deleteNote as dbDeleteNote
} from '../db/indexeddb.js';

const router = useRouter();
const route = useRoute();

const noteId = ref(route.params.id);
const tags = ref([]);
const selectedTags = ref([]);
const newTag = ref('');
const note = ref(null);
const title = ref('');
const contentHtml = ref('');
const editorRef = ref(null);
const color = ref('#000000');

onMounted(async () => {
  tags.value = await getAllTags();
  await loadNoteById(noteId.value);
});

watch(
  () => route.params.id,
  async (id) => {
    noteId.value = id;
    await loadNoteById(id);
  }
);

async function loadNoteById(id) {
  const allNotes = await getAllNotes();
  if (id) {
    const found = allNotes.find(n => String(n.id) === String(id));
    note.value = found || null;
    title.value = note.value?.title || '';
    selectedTags.value = note.value ? [...(note.value.tags || [])] : [];
    contentHtml.value = note.value?.contentHtml ?? (note.value?.content ? escapeHtml(note.value.content) : '');
  } else {
    note.value = null;
    title.value = '';
    selectedTags.value = [];
    contentHtml.value = '';
  }
  setTimeout(() => {
    if (editorRef.value) {
      editorRef.value.innerHTML = contentHtml.value || '';
    }
  }, 0);
}

function toggleTag(tag) {
  const idx = selectedTags.value.indexOf(tag);
  if (idx === -1) selectedTags.value.push(tag);
  else selectedTags.value.splice(idx, 1);
}

async function addNewTag() {
  const t = newTag.value.trim();
  if (!t) return;
  if (!tags.value.includes(t)) {
    await dbAddTag(t);
    tags.value = await getAllTags();
  }
  if (!selectedTags.value.includes(t)) selectedTags.value.push(t);
  newTag.value = '';
}

function onEditorInput() {
  if (editorRef.value) contentHtml.value = editorRef.value.innerHTML;
}

function onPaste(e) {
  e.preventDefault();
  const text = (e.clipboardData || window.clipboardData).getData('text/plain');
  document.execCommand('insertText', false, text);
}

function format(cmd) {
  document.execCommand(cmd);
  onEditorInput();
}

function applyColor() {
  document.execCommand('foreColor', false, color.value);
  onEditorInput();
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('\n', '<br>');
}

function formatDate(ts) {
  try { return new Date(ts).toLocaleString(); } catch { return ''; }
}

async function saveNote() {
  const payload = {
    title: title.value,
    contentHtml: contentHtml.value,
    content: (editorRef.value ? editorRef.value.innerText : '').trim(),
    tags: [...selectedTags.value],
    updatedAt: Date.now()
  };
  if (noteId.value && note.value) {
    await dbUpdateNote({ ...note.value, ...payload });
  } else {
    payload.createdAt = Date.now();
    const id = await dbAddNote(payload);
    router.push({ name: 'NoteDetail', params: { id } });
    return;
  }
  router.push({ name: 'Dashboard' });
}

async function deleteCurrentNote() {
  if (!note.value) return;
  if (confirm('Bạn có chắc muốn xóa ghi chú này?')) {
    await dbDeleteNote(note.value.id);
    router.push({ name: 'Dashboard' });
  }
}

function goBack() {
  router.push({ name: 'Dashboard' });
}
</script>

<style scoped>
.note-detail-root {
  max-width: 900px;
  margin: 0 auto;
  padding: 1.2rem 0.5rem 0.5rem 0.5rem;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.07);
}
.header-bar {
  width: 100%;
  background: #4683b7;
  color: #fff;
  display: flex;
  align-items: center;
  padding: 0.5rem 0;
  justify-content: flex-end;
  box-shadow: 0 1px 8px rgba(46, 100, 160, 0.07);
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
}
.toolbar-group {
  display: flex;
  gap: 0.7rem;
  align-items: center;
  margin-right: 1.2rem;
}
.format-btn {
  background: none;
  border: none;
  color: #fff;
  font-size: 1.14rem;
  cursor: pointer;
  padding: 0 0.7rem;
  border-radius: 4px;
  transition: background 0.2s;
  margin-right: 0.1rem;
}
.format-btn:hover {
  background: #35679e;
}
.color-btn {
  width: 30px;
  height: 30px;
  border: none;
  background: transparent;
  cursor: pointer;
  margin-left: 0.2rem;
}
.main-content {
  padding-top: 70px;
  max-width: 96vw;
  margin: 0 auto;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-bottom: 1rem;
}
.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  align-items: center;
  margin-bottom: 0.5rem;
  margin-top: 1.2rem;
}
.tag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.tag-chip {
  padding: 0.28em 0.7em;
  border-radius: 999px;
  border: 1px solid #ccc;
  background: #f5f5f5;
  cursor: pointer;
  font-size: 0.95rem;
  transition: background 0.2s;
}
.tag-chip.active {
  background: #2196f3;
  color: #fff;
  border-color: #1976d2;
}
.add-tag {
  display: flex;
  gap: 0.4rem;
  align-items: center;
  margin-bottom: 1rem;
}
.add-tag input {
  flex: 1;
  padding: 0.4rem;
  border-radius: 6px;
  border: 1px solid #ddd;
  min-width: 100px;
}
.add-tag button {
  padding: 0.4rem 0.7rem;
  border-radius: 6px;
  background: #2196f3;
  color: white;
  border: none;
  font-size: 0.95rem;
}
.note-title {
  width: 100%;
  font-size: 1.25rem;
  font-weight: 500;
  margin-top: 2px;
  margin-bottom: 0.8rem;
  padding: 0.8rem 1.2rem;
  border-radius: 7px;
  border: 1px solid #dddddd;
  background: #fff;
  box-sizing: border-box;
}
.editor-area {
  border: 1px solid #eee;
  border-radius: 0 0 8px 8px;
  background: #fff;
  margin-bottom: 0.7rem;
  min-height: 420px;
  padding: 0.7rem 1.2rem;
  box-sizing: border-box;
}
.editor {
  min-height: 350px;
  width: 100%;
  padding: 0.8rem 0.2rem 0.2rem 0.2rem;
  font-size: 1.08rem;
  line-height: 1.72;
  outline: none;
  background: #fff;
  border: none;
  resize: none;
  box-sizing: border-box;
}
.editor:focus {
  box-shadow: 0 0 0 2px #4683b744;
}
.actions-row {
  display: flex;
  align-items: center;
  gap: 1.3rem;
  margin-top: 1.3rem;
  margin-left: 0.2rem;
}
.save-btn {
  background: #4683b7;
  color: #fff;
  border: none;
  padding: 0.7rem 1.7rem;
  border-radius: 6px;
  font-size: 1.08rem;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 1px 8px rgba(46,100,160,0.07);
  transition: background 0.2s;
}
.save-btn:hover {
  background: #35679e;
}
.delete-btn {
  background: #f55;
  color: white;
  border: none;
  padding: 0.7rem 1.2rem;
  border-radius: 6px;
  font-size: 1.05rem;
  cursor: pointer;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(255,85,85,0.07);
  transition: background 0.2s;
}
.delete-btn:hover {
  background: #c62828;
}
.back-btn {
  background: none;
  border: 1px solid #2196f3;
  color: #2196f3;
  font-size: 1.05rem;
  cursor: pointer;
  font-weight: 500;
  padding: 0.4rem 0.7rem;
  border-radius: 6px;
  transition: background 0.2s;
}
.back-btn:hover {
  background: #e3f2fd;
}
.meta {
  display: flex;
  gap: 1.5rem;
  font-size: 0.95rem;
  color: #888;
  margin-top: 0.5rem;
}
.helper-row .hint {
  color: #666;
  font-size: 0.93rem;
  margin-top: 0.5rem;
}
@media (max-width: 700px) {
  .main-content {
    padding: 1.3rem 0.1rem 0.5rem 0.1rem;
    max-width: 100vw;
  }
  .editor-area {
    min-height: 180px;
    padding: 0.5rem 0.4rem;
  }
  .note-title {
    padding: 0.6rem 0.5rem;
    font-size: 1.08rem;
  }
  .actions-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.7rem;
    margin-top: 0.6rem;
  }
  .header-bar {
    flex-wrap: wrap;
    padding: 0.5rem 0.2rem;
  }
  .toolbar-group {
    margin: 0.5rem 0 0 0;
    gap: 0.5rem;
  }
}
</style>