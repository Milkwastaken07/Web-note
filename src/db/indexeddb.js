import Dexie from "dexie";

// Tạo database
export const db = new Dexie("noteAppDB");
db.version(1).stores({
  notes: "++id, title, content, tags, createdAt, updatedAt",
  tags: "&name"
});

// Notes CRUD

export async function getAllNotes() {
  return await db.notes.toArray();
}

// Thêm mới ghi chú
export async function addNote(note) {
  // Luôn thêm mới, không kiểm tra id
  return await db.notes.add(note);
}

// Cập nhật ghi chú
export async function updateNote(note) {
  // Chỉ cập nhật nếu đã có id
  if (!note.id) throw new Error("Note phải có id để cập nhật");
  return await db.notes.put(note);
}

// Xóa ghi chú
export async function deleteNote(id) {
  return await db.notes.delete(id);
}

// Tags CRUD
export async function getAllTags() {
  return (await db.tags.toArray()).map(t => t.name);
}

export async function addTag(name) {
  return await db.tags.put({ name });
}