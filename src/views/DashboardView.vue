<template>
  <TagFilter :tags="tags" v-model="selectedTags" />
  <div class="dashboard-main">
    <h1>Notes Dashboard</h1>
    <div style="position:relative;">
      <input
        v-model="searchText"
        @focus="dropdownVisible = true"
        @input="dropdownVisible = true"
        @keydown.down.prevent="moveActive(1)"
        @keydown.up.prevent="moveActive(-1)"
        @keydown.enter.prevent="selectActive"
        @keydown.esc="dropdownVisible = false"
        @blur="onBlur"
        placeholder="Tìm kiếm ghi chú theo tiêu đề hoặc nội dung..."
        style="margin-bottom:1rem;width:100%;padding:0.5rem"
        autocomplete="off"
        ref="searchInput"
      />
      <ul
        v-if="dropdownVisible && searchText && searchResults.length"
        class="dropdown"
        style="position:absolute;z-index:10;left:0;right:0;max-height:300px;overflow:auto;background:white;border:1px solid #ccc;border-radius:4px;"
      >
        <li
          v-for="(note, idx) in searchResults"
          :key="note.id"
          :class="{active: idx === activeIndex}"
          style="padding:8px;cursor:pointer;"
          @mousedown.prevent="selectNote(note)"
        >
          <div><strong v-html="highlight(note.title)"></strong></div>
          <div style="font-size:0.95em;color:#555;" v-html="highlight(note.content)"></div>
        </li>
      </ul>
    </div>
    <div class="actions-row">
      <button @click="goToAddNote" style="margin-bottom:1rem;">+ Thêm ghi chú</button>
      <div class="sort-dropdown">
        <label for="sortBy" style="margin-right:0.5rem;">Sắp xếp theo:</label>
        <select id="sortBy" v-model="sortBy">
          <option value="updatedAt">Cập nhật mới nhất</option>
          <option value="title">Tên (A-Z)</option>
        </select>
      </div>
    </div>

    <NoteList
      :notes="filteredAndSortedNotes"
      @view-note="goToNoteDetail"
      @delete-note="deleteNote"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted as vueOnMounted } from 'vue';
import { useRouter } from 'vue-router';
import NoteList from '../components/NoteList.vue';
import TagFilter from '../components/TagFilter.vue';
import { getAllNotes, getAllTags, deleteNote as dbDeleteNote } from '../db/indexeddb.js';

const router = useRouter();
const notes = ref([]);
const tags = ref([]);
const selectedTags = ref([]);
const searchText = ref('');
const dropdownVisible = ref(false);
const activeIndex = ref(-1);
const searchInput = ref(null);
const sortBy = ref('updatedAt'); // mặc định sắp xếp theo cập nhật mới nhất

const isSearching = computed(() => searchText.value.trim() && dropdownVisible.value && searchResults.value.length);

// === Lọc và sắp xếp ghi chú theo tag đã chọn và sortBy ===
const filteredAndSortedNotes = computed(() => {
  // Nếu đang tìm kiếm bằng text, ưu tiên searchResults
  if (isSearching.value) {
    return sortNotes(searchResults.value);
  }
  let filtered = notes.value;
  if (selectedTags.value.length) {
    filtered = notes.value.filter(note =>
      Array.isArray(note.tags) && note.tags.some(tag => selectedTags.value.includes(tag))
    );
  }
  return sortNotes(filtered);
});

function sortNotes(arr) {
  const arrCopy = [...arr];
  if (sortBy.value === 'title') {
    arrCopy.sort((a, b) => {
      const aTitle = (a.title || '').trim();
      const bTitle = (b.title || '').trim();
      const aNum = /^\d+$/.test(aTitle) ? parseInt(aTitle, 10) : null;
      const bNum = /^\d+$/.test(bTitle) ? parseInt(bTitle, 10) : null;

      if (aNum !== null && bNum !== null) {
        // Cả hai đều là số, so sánh số
        return aNum - bNum;
      }
      if (aNum !== null) {
        // a là số, b không phải số => a lên trước
        return -1;
      }
      if (bNum !== null) {
        // b là số, a không phải số => b lên trước
        return 1;
      }
      // Cả hai đều không phải số, so sánh chữ cái
      return aTitle.localeCompare(bTitle, 'vi', { sensitivity: 'base' });
    });
  } else {
    // updatedAt mặc định
    arrCopy.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  return arrCopy;
}

// === Tìm kiếm theo text ===
const searchResults = computed(() => {
  if (!searchText.value.trim()) return [];
  const keyword = searchText.value.trim().toLowerCase();
  const matchesTitle = [];
  const matchesContent = [];
  for (const note of notes.value) {
    const title = (note.title || '').toLowerCase();
    const content = (note.content || '').toLowerCase();
    if (title.includes(keyword)) {
      matchesTitle.push(note);
    } else if (content.includes(keyword)) {
      matchesContent.push(note);
    }
  }
  return [...matchesTitle, ...matchesContent];
});

function highlight(text) {
  if (!searchText.value.trim()) return text;
  const query = searchText.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${query})`, 'gi');
  return (text || '').replace(regex, '<span style="background:yellow;">$1</span>');
}

function moveActive(dir) {
  if (!dropdownVisible.value || !searchResults.value.length) return;
  activeIndex.value += dir;
  if (activeIndex.value < 0) activeIndex.value = searchResults.value.length - 1;
  if (activeIndex.value >= searchResults.value.length) activeIndex.value = 0;
  scrollToActive();
}

function selectNote(note) {
  dropdownVisible.value = false;
  searchText.value = '';
  goToNoteDetail(note);
}

function selectActive() {
  if (
    dropdownVisible.value &&
    searchResults.value.length &&
    activeIndex.value >= 0 &&
    activeIndex.value < searchResults.value.length
  ) {
    selectNote(searchResults.value[activeIndex.value]);
  }
}

function onBlur(e) {
  setTimeout(() => {
    dropdownVisible.value = false;
    activeIndex.value = -1;
  }, 150);
}

function goToNoteDetail(note) {
  router.push({ name: 'NoteDetail', params: { id: note.id } });
}
function goToAddNote() {
  router.push({ name: 'NoteDetail' });
}

async function refreshNotes() {
  notes.value = await getAllNotes();
}
async function deleteNote(id) {
  if (confirm('Bạn có chắc muốn xóa ghi chú này?')) {
    await dbDeleteNote(id);
    await refreshNotes();
  }
}
vueOnMounted(async () => {
  tags.value = await getAllTags();
  await refreshNotes();
});

function scrollToActive() {
  nextTick(() => {
    const dropdown = document.querySelector('.dropdown');
    if (!dropdown) return;
    const active = dropdown.querySelector('.active');
    if (active) {
      active.scrollIntoView({ block: 'nearest' });
    }
  });
}
</script>

<style scoped>
.dashboard-main {
  padding-left: 140px;
}
.actions-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}
.sort-dropdown select {
  padding: 0.3em 0.7em;
  border-radius: 6px;
  border: 1px solid #ccc;
  font-size: 1rem;
}
.sort-dropdown label {
  font-size: 1rem;
  color: #333;
}
.dropdown {
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  list-style: none;
  padding: 0;
  margin: 0;
}
.dropdown li.active {
  background: #f0f7ff;
}
.dropdown li span[style*="background:yellow"] {
  font-weight: bold;
}
</style>