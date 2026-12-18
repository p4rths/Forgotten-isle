'use strict';
/* journal.js — remembers which discoveries and documents have been found, in order. */
class Journal {
  constructor() { this.discoveries = []; this.documents = []; this.unread = false; }
  discover(id) { return this.record(this.discoveries, DISCOVERIES, id); }
  addDocument(id) { return this.record(this.documents, DOCUMENTS, id); }
  record(list, source, id) {
    if (!source[id]) throw new Error(`Unknown journal entry: ${id}`);
    if (list.includes(id)) return false;
    list.push(id);
    this.unread = true;
    return true;
  }
  serialize() { return { discoveries: this.discoveries, documents: this.documents }; }
  load(data) {
    const keep = (list, source) => (Array.isArray(list) ? list.filter((id) => source[id]) : []);
    this.discoveries = keep(data && data.discoveries, DISCOVERIES);
    this.documents = keep(data && data.documents, DOCUMENTS);
    this.unread = false;
  }
}
