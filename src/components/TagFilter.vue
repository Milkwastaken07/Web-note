<template>
  <div class="tag-sidebar">
    <div class="tag-list">
      <button
        v-for="tag in tags"
        :key="tag"
        :class="['tag-btn', { active: modelValue.includes(tag) }]"
        @click="toggleTag(tag)"
      >
        {{ tag }}
      </button>
    </div>
    <button v-if="modelValue.length" class="clear-btn" @click="clearFilter">Xóa lọc</button>
  </div>
</template>

<script setup>
const props = defineProps({
  tags: { type: Array, default: () => [] },
  modelValue: { type: Array, default: () => [] }
});
const emit = defineEmits(["update:modelValue"]);

function toggleTag(tag) {
  const arr = [...props.modelValue];
  const idx = arr.indexOf(tag);
  if (idx === -1) arr.push(tag);
  else arr.splice(idx, 1);
  emit("update:modelValue", arr);
}
function clearFilter() {
  emit("update:modelValue", []);
}
</script>

<style scoped>
.tag-sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 120px;
  background: #f5f5f5;
  border-right: 1px solid #ddd;
  padding: 1rem 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 100;
}
.tag-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  overflow-y: auto;
  max-height: 80vh;
  width: 100%;
}
.tag-btn {
  background: #e0e0e0;
  border: none;
  border-radius: 4px;
  padding: 0.5em 0.5em;
  cursor: pointer;
  width: 100%;
  text-align: left;
  transition: background 0.2s;
}
.tag-btn.active {
  background: #2196f3;
  color: white;
  font-weight: bold;
}
.clear-btn {
  margin-top: 1rem;
  background: #f55;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 0.25em 0.75em;
  cursor: pointer;
  width: 100%;
}
.clear-btn:hover {
  opacity: 0.85;
}
</style>