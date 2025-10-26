<template>
  <div>
    <div v-if="!notes.length">Chưa có ghi chú nào.</div>
    <div v-for="note in notes" :key="note.id" class="note-item">
      <h3 @click="$emit('view-note', note)" style="cursor:pointer">{{ note.title }}</h3>
      <div class="note-tags">
        <span v-for="tag in note.tags" :key="tag" class="note-tag">{{ tag }}</span>
      </div>
      <p>{{ note.content }}</p>
      <small>Ngày tạo: {{ new Date(note.createdAt).toLocaleString() }}</small>
      <div>
        <button @click="$emit('view-note', note)">Sửa</button>
        <button @click="$emit('delete-note', note.id)">Xóa</button>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  notes: { type: Array, default: () => [] },
  tags: { type: Array, default: () => [] }
});
</script>

<style scoped>
.note-item {
  border: 1px solid #ccc;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
  background: #fafafa;
}
.note-tags {
  margin-bottom: 0.25rem;
}
.note-tag {
  background: #e0e0e0;
  border-radius: 4px;
  margin-right: 0.25rem;
  padding: 0 0.5em;
  font-size: 0.9em;
}
button {
  margin-top: 0.5rem;
  margin-right: 0.5rem;
  background: #2196f3;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 0.25em 1em;
  cursor: pointer;
}
button:last-child {
  background: #f55;
}
button:hover {
  opacity: 0.85;
}
</style>