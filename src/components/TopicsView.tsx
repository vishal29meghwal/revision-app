/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Trash2, 
  Edit3, 
  Plus, 
  SlidersHorizontal, 
  BookOpen, 
  Calendar, 
  Tag, 
  FolderOpen,
  ArrowUpDown,
  CalendarDays,
  X
} from 'lucide-react';
import { Topic } from '../types';

interface TopicsViewProps {
  topics: Topic[];
  onAddTopic: (topic: { title: string; subject?: string; tags?: string[] }) => void;
  onEditTopic: (id: string, updated: { title: string; subject?: string; tags?: string[] }) => void;
  onDeleteTopic: (id: string) => void;
}

type SortOption = 'subject' | 'date-added' | 'next-revision' | 'last-revised';

export default function TopicsView({ topics, onAddTopic, onEditTopic, onDeleteTopic }: TopicsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('next-revision');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Modals / Drawers state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);

  // Form states
  const [titleInput, setTitleInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [formError, setFormError] = useState('');

  // Handle Search & Filter
  const filteredTopics = useMemo(() => {
    return topics.filter((topic) => {
      const query = searchQuery.toLowerCase();
      const matchTitle = topic.title.toLowerCase().includes(query);
      const matchSubject = topic.subject?.toLowerCase().includes(query) ?? false;
      const matchTags = topic.tags?.some((t) => t.toLowerCase().includes(query)) ?? false;
      return matchTitle || matchSubject || matchTags;
    });
  }, [topics, searchQuery]);

  // Handle Sorting
  const sortedTopics = useMemo(() => {
    return [...filteredTopics].sort((a, b) => {
      let comparison = 0;

      if (sortBy === 'subject') {
        const subA = a.subject?.toLowerCase() || 'zzz';
        const subB = b.subject?.toLowerCase() || 'zzz';
        comparison = subA.localeCompare(subB);
      } else if (sortBy === 'date-added') {
        comparison = a.createdAt.localeCompare(b.createdAt);
      } else if (sortBy === 'next-revision') {
        comparison = a.nextRevisionAt.localeCompare(b.nextRevisionAt);
      } else if (sortBy === 'last-revised') {
        const revA = a.lastRevisedAt || '';
        const revB = b.lastRevisedAt || '';
        comparison = revA.localeCompare(revB);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredTopics, sortBy, sortOrder]);

  const toggleSortOrder = () => {
    setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
  };

  const handleOpenAdd = () => {
    setTitleInput('');
    setSubjectInput('');
    setTagsInput('');
    setFormError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (topic: Topic) => {
    setEditingTopic(topic);
    setTitleInput(topic.title);
    setSubjectInput(topic.subject || '');
    setTagsInput(topic.tags?.join(', ') || '');
    setFormError('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim()) {
      setFormError('Title is required.');
      return;
    }

    const tagsArray = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onAddTopic({
      title: titleInput.trim(),
      subject: subjectInput.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    });

    setShowAddModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic) return;
    if (!titleInput.trim()) {
      setFormError('Title is required.');
      return;
    }

    const tagsArray = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onEditTopic(editingTopic.id, {
      title: titleInput.trim(),
      subject: subjectInput.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    });

    setEditingTopic(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this topic from your revision syllabus? This cannot be undone.')) {
      onDeleteTopic(id);
      setEditingTopic(null);
    }
  };

  return (
    <div className="pb-24 max-w-md mx-auto px-4 mt-6">
      {/* Header & Controls */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight font-sans">
            Syllabus Library
          </h2>
          <p className="text-xs text-[#74777f] dark:text-zinc-400 mt-1 font-medium">
            Syllabus list containing {topics.length} studied {topics.length === 1 ? 'topic' : 'topics'}.
          </p>
        </div>

        <button
          id="add-topic-library-btn"
          onClick={handleOpenAdd}
          className="h-10 px-4 bg-[#0056d2] hover:bg-opacity-95 text-white rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Add Topic
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-4">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400">
          <Search className="w-5 h-5" />
        </div>
        <input
          id="topic-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search topics, subjects, or tags..."
          className="w-full pl-12 pr-4 py-3 bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all font-semibold text-sm"
        />
      </div>

      {/* Sorting panel */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5 bg-[#f0f3fa] dark:bg-zinc-900/40 p-3 rounded-2xl border border-[#dce2f0] dark:border-zinc-800/50">
        <div className="flex items-center gap-1.5 text-xs text-[#44474e] dark:text-zinc-400 font-bold font-sans">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Sort:</span>
        </div>

        <div className="flex items-center gap-1.5 flex-1 justify-end">
          <select
            id="topic-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 py-1.5 px-2.5 rounded-xl focus:outline-none cursor-pointer"
          >
            <option value="next-revision">Next Revision</option>
            <option value="date-added">Date Added</option>
            <option value="subject">Subject</option>
            <option value="last-revised">Last Revised</option>
          </select>

          <button
            id="topic-sort-order-btn"
            onClick={toggleSortOrder}
            className="p-1.5 bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-xl transition-all hover:bg-zinc-50 cursor-pointer"
            title={sortOrder === 'asc' ? 'Sorting Ascending' : 'Sorting Descending'}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grid of sorted topics */}
      <AnimatePresence mode="popLayout">
        {sortedTopics.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-3xl p-8 shadow-xs"
          >
            <FolderOpen className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 font-sans tracking-tight">
              No Topics Found
            </h4>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
              Try altering your search term or log a new study topic.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {sortedTopics.map((topic) => (
              <motion.div
                key={topic.id}
                layoutId={`topic-library-card-${topic.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                id={`topic-library-card-${topic.id}`}
                className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-2xl p-4 shadow-sm relative flex items-start justify-between hover:shadow-md transition-all duration-200"
              >
                <div className="flex-1 min-w-0 pr-2">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    {topic.subject && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-[#f0f0f3] dark:bg-zinc-800 text-[#44474e] dark:text-zinc-300 text-[9px] font-bold rounded uppercase tracking-wide">
                        <BookOpen className="w-2.5 h-2.5" />
                        {topic.subject}
                      </span>
                    )}
                    {topic.tags && topic.tags.map((tag, idx) => (
                      <span key={idx} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/40 dark:border-zinc-800/40 text-zinc-500 dark:text-zinc-400 text-[9px] font-medium rounded-md">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate leading-snug">
                    {topic.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-3 text-[10px] font-mono text-zinc-400 dark:text-zinc-500 font-medium">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="w-3 h-3 text-zinc-350 dark:text-zinc-650" />
                      Next: <span className="text-[#0056d2] dark:text-[#dbe1ff] font-bold">{topic.nextRevisionAt}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-zinc-350 dark:text-zinc-650" />
                      Added: {topic.createdAt}
                    </span>
                    <span className="inline-flex items-center px-1.5 py-0.5 bg-[#e8def8] dark:bg-zinc-800 text-[#1d192b] dark:text-[#e8def8] text-[9px] font-bold rounded">
                      Stage {topic.stage}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 self-center">
                  <button
                    id={`btn-edit-topic-${topic.id}`}
                    onClick={() => handleOpenEdit(topic)}
                    className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 rounded-xl transition-all active:scale-90 cursor-pointer"
                    title="Edit Topic"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    id={`btn-delete-topic-${topic.id}`}
                    onClick={() => handleDelete(topic.id)}
                    className="p-2 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 rounded-xl transition-all active:scale-90 cursor-pointer"
                    title="Delete Topic"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Add Topic Drawer */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 z-50 bg-black"
            />
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 rounded-t-[2.5rem] p-6 max-w-md mx-auto shadow-2xl"
            >
              {/* Handlebar */}
              <div className="w-12 h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-6" />

              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-4 tracking-tight">
                Log Studied Topic
              </h2>

              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div>
                  <label htmlFor="lib-title-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Topic Title (required)
                  </label>
                  <input
                    id="lib-title-input"
                    type="text"
                    value={titleInput}
                    onChange={(e) => {
                      setTitleInput(e.target.value);
                      setFormError('');
                    }}
                    placeholder="e.g. Directive Principles"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="lib-subject-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Subject (optional)
                  </label>
                  <input
                    id="lib-subject-input"
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    placeholder="e.g. Polity"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="lib-tags-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Tags (optional, comma-separated)
                  </label>
                  <input
                    id="lib-tags-input"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="e.g. constitution, core"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button
                    id="lib-add-cancel-btn"
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="py-3 px-4 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-sm rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="lib-add-save-btn"
                    type="submit"
                    className="py-3 px-4 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-sm rounded-xl transition-colors cursor-pointer"
                  >
                    Log Topic
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Edit Topic Drawer */}
      <AnimatePresence>
        {editingTopic && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingTopic(null)}
              className="fixed inset-0 z-50 bg-black"
            />
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 rounded-t-[2.5rem] p-6 max-w-md mx-auto shadow-2xl"
            >
              {/* Handlebar */}
              <div className="w-12 h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-6" />

              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
                  Edit Topic Details
                </h2>
                <button
                  id="btn-delete-from-edit"
                  type="button"
                  onClick={() => handleDelete(editingTopic.id)}
                  className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors cursor-pointer"
                  title="Delete Topic"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label htmlFor="edit-title-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Topic Title
                  </label>
                  <input
                    id="edit-title-input"
                    type="text"
                    value={titleInput}
                    onChange={(e) => {
                      setTitleInput(e.target.value);
                      setFormError('');
                    }}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="edit-subject-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Subject
                  </label>
                  <input
                    id="edit-subject-input"
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="edit-tags-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Tags (comma-separated)
                  </label>
                  <input
                    id="edit-tags-input"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button
                    id="edit-cancel-btn"
                    type="button"
                    onClick={() => setEditingTopic(null)}
                    className="py-3 px-4 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-sm rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="edit-save-btn"
                    type="submit"
                    className="py-3 px-4 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-sm rounded-xl transition-colors cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
