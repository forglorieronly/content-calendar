import { useRef, useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import type { Post, Platform, PostType, PostStatus, PostMedia, Captions } from '../types'
import {
  POST_TYPE_LABELS, STATUS_LABELS, PLATFORM_LABELS, PLATFORMS,
  CAPTION_LIMITS, captionFor, primaryPlatform, anyCaption,
} from '../types'
import { createPost, updatePost, deletePost, uploadMedia, deleteMedia } from '../hooks/usePosts'
import { useComments } from '../hooks/useComments'
import PostPreview from './PostPreview'
import PlatformToggle from './PlatformToggle'
import CommentThread from './CommentThread'
import StatusBadge from './StatusBadge'
import { XIcon, TrashIcon, DownloadIcon, CopyIcon, UploadIcon, ChevronLeftIcon, ChevronRightIcon, ImagePlaceholderIcon } from './icons'
import { useToast } from '../lib/toast'
import { useConfirm } from '../lib/confirm'
import { useEscapeKey, useFocusTrap } from '../lib/useModalA11y'
import { DATE_KEY_FORMAT } from '../lib/format'

const POST_TYPES = Object.keys(POST_TYPE_LABELS) as PostType[]
const STATUSES = Object.keys(STATUS_LABELS) as PostStatus[]

/** Editor-local captions: every platform present, so the textarea is never undefined. */
type CaptionDraft = Record<Platform, string>

const captionsOf = (post: Post): CaptionDraft => ({
  instagram: captionFor(post, 'instagram'),
  linkedin: captionFor(post, 'linkedin'),
  facebook: captionFor(post, 'facebook'),
})

/** Only persist copy that actually exists, so `captions` stays free of empty keys. */
const toStoredCaptions = (draft: CaptionDraft): Captions =>
  PLATFORMS.reduce<Captions>((acc, p) => {
    if (draft[p]) acc[p] = draft[p]
    return acc
  }, {})

const samePlatforms = (a: Platform[], b: Platform[]) =>
  a.length === b.length && PLATFORMS.every(p => a.includes(p) === b.includes(p))

// ── MediaUploader ──────────────────────────────────────────────────────────────
interface MediaUploaderProps {
  postId: string
  media: PostMedia[]
  onUploaded: () => void
  onDeleted: () => void
}

function MediaUploader({ postId, media, onUploaded, onDeleted }: MediaUploaderProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const { showToast } = useToast()
  const confirm = useConfirm()

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      for (let i = 0; i < files.length; i++) {
        await uploadMedia(postId, files[i], media.length + i)
      }
      onUploaded()
    } catch {
      showToast('Upload failed. Check your Supabase storage bucket is set up.', { kind: 'error' })
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  const handleDelete = async (m: PostMedia) => {
    const ok = await confirm({
      title: 'Delete this file?',
      description: `"${m.file_name}" will be permanently removed.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    await deleteMedia(m.id, m.file_url)
    onDeleted()
  }

  const handleDownload = (m: PostMedia) => {
    const a = document.createElement('a')
    a.href = m.file_url
    a.download = m.file_name
    a.target = '_blank'
    a.click()
  }

  return (
    <div>
      {/* Existing media */}
      {media.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {media.sort((a, b) => a.sort_order - b.sort_order).map(m => (
            <div key={m.id} className="relative group rounded-lg overflow-hidden bg-surface-inset aspect-square">
              {m.file_type.startsWith('video/') ? (
                <video src={m.file_url} className="w-full h-full object-cover" />
              ) : (
                <img src={m.file_url} alt={m.file_name} className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => handleDownload(m)}
                  aria-label={`Download ${m.file_name}`}
                  title="Download"
                  className="w-8 h-8 rounded-full bg-brand-teal text-brand-dark flex items-center justify-center hover:bg-brand-teal-hover transition-colors"
                >
                  <DownloadIcon />
                </button>
                <button
                  onClick={() => handleDelete(m)}
                  aria-label={`Delete ${m.file_name}`}
                  title="Delete"
                  className="w-8 h-8 rounded-full bg-red-500/80 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
                >
                  <TrashIcon />
                </button>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1.5 py-1 text-xs text-gray-300 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                {m.file_name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center gap-2 cursor-pointer transition-all ${
          dragOver
            ? 'border-brand-teal bg-brand-teal/10'
            : 'border-border-muted hover:border-brand-teal/60 hover:bg-surface-inset'
        }`}
      >
        <div className={`text-brand-teal transition-transform ${dragOver ? 'scale-110' : ''}`}>
          {uploading ? (
            <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity=".25"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="#13BDCE"/>
            </svg>
          ) : <UploadIcon />}
        </div>
        <p className="text-sm text-gray-500 text-center">
          {uploading ? 'Uploading…' : 'Drop files here or click to upload'}
        </p>
        <p className="text-xs text-gray-400">Images & videos supported</p>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={e => handleFiles(e.target.files)}
        />
      </div>
    </div>
  )
}

// ── DayPostList (list of posts for a day) ─────────────────────────────────────
interface DayPostListProps {
  posts: Post[]
  onSelect: (post: Post) => void
  onNewPost: () => void
}

function DayPostList({ posts, onSelect, onNewPost }: DayPostListProps) {
  return (
    <div className="flex flex-col gap-2">
      {posts.map(post => (
        <button
          key={post.id}
          onClick={() => onSelect(post)}
          className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-surface-card hover:bg-surface-card-hover border border-border-muted hover:border-brand-teal/50 transition-all group"
        >
          {/* Thumbnail */}
          <div className="w-14 h-14 rounded-lg bg-surface-thumb overflow-hidden shrink-0 flex items-center justify-center">
            {post.media && post.media[0] ? (
              post.media[0].file_type.startsWith('video/') ? (
                <video src={post.media[0].file_url} className="w-full h-full object-cover" />
              ) : (
                <img src={post.media[0].file_url} alt="" className="w-full h-full object-cover" />
              )
            ) : (
              <ImagePlaceholderIcon className="w-6 h-6 text-gray-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <StatusBadge status={post.status} />
              <span className="text-xs text-gray-600">{POST_TYPE_LABELS[post.post_type]}</span>
            </div>
            <p className="text-sm text-gray-700 truncate">{anyCaption(post) || 'No caption'}</p>
          </div>
          <ChevronRightIcon className="w-4 h-4 shrink-0 text-gray-400 group-hover:text-brand-teal transition-colors" />
        </button>
      ))}
      <button
        onClick={onNewPost}
        className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-border-muted hover:border-brand-teal/60 text-gray-600 hover:text-brand-teal transition-all text-sm font-medium"
      >
        + Add Post
      </button>
    </div>
  )
}

// ── PostEditor ─────────────────────────────────────────────────────────────────
interface PostEditorProps {
  post: Post
  /** The platform the calendar is filtered by — decides which tab opens first. */
  filterPlatform: Platform
  /**
   * Networks the active panel allows. A single entry means there is nothing to
   * choose, so the platform picker and caption tabs are hidden entirely.
   */
  platformOptions: Platform[]
  /** Group the preview posts as, when the panel is a Facebook group. */
  groupLabel: string | null
  onSave: (data: Partial<Post>) => Promise<void>
  onDelete: () => Promise<void>
  onMediaChange: () => void
  onBack: () => void
  onDirtyChange: (dirty: boolean) => void
}

function PostEditor({ post, filterPlatform, platformOptions, groupLabel, onSave, onDelete, onMediaChange, onBack, onDirtyChange }: PostEditorProps) {
  // A panel with one network has nothing to pick: no platform grid, no caption tabs.
  const singlePlatform = platformOptions.length === 1
  const [captions, setCaptions] = useState<CaptionDraft>(() => captionsOf(post))
  const [platforms, setPlatforms] = useState<Platform[]>(() => post.platforms ?? [])
  const [status, setStatus] = useState<PostStatus>(post.status)
  const [postType, setPostType] = useState<PostType>(post.post_type)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'edit' | 'comments'>('edit')
  // The caption tab drives the preview — you always see the copy you're editing.
  // In a single-network panel there is only ever one answer, even for a row whose
  // `platforms` is empty or stale.
  const [activePlatform, setActivePlatform] = useState<Platform>(() =>
    singlePlatform
      ? platformOptions[0]
      : post.platforms?.includes(filterPlatform) ? filterPlatform : primaryPlatform(post)
  )
  const { comments, loading: commentsLoading, addComment, deleteComment } = useComments(post.id)
  const confirm = useConfirm()

  const saved = captionsOf(post)
  const isDirty =
    PLATFORMS.some(p => captions[p] !== saved[p]) ||
    !samePlatforms(platforms, post.platforms ?? []) ||
    status !== post.status ||
    postType !== post.post_type

  const livePost: Post = {
    ...post,
    captions: toStoredCaptions(captions),
    platforms,
    status,
    post_type: postType,
  }

  const activeCaption = captions[activePlatform]
  const activeLimit = CAPTION_LIMITS[activePlatform]

  const setActiveCaption = (value: string) =>
    setCaptions(c => ({ ...c, [activePlatform]: value }))

  // A post must always target at least one network, so the last one can't be removed.
  const togglePlatform = (p: Platform) => {
    setPlatforms(current => {
      const next = current.includes(p)
        ? current.filter(x => x !== p)
        : platformOptions.filter(x => current.includes(x) || x === p)
      return next.length === 0 ? current : next
    })
    if (!platforms.includes(p)) setActivePlatform(p)
  }

  // Draft once, then fan the same copy out and tweak per network.
  const copyToOtherPlatforms = () =>
    setCaptions(c => platformOptions.reduce<CaptionDraft>(
      (acc, p) => ({ ...acc, [p]: c[activePlatform] }), { ...c }
    ))

  useEffect(() => { onDirtyChange(isDirty) }, [isDirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  const handleSave = async () => {
    setSaving(true)
    await onSave({ captions: toStoredCaptions(captions), platforms, status, post_type: postType })
    setSaving(false)
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeCaption)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleBack = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: 'Discard unsaved changes?',
        description: 'You have edits that haven’t been saved yet.',
        confirmLabel: 'Discard',
        danger: true,
      })
      if (!ok) return
    }
    onBack()
  }

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Delete this post?',
      description: 'This will permanently remove the post, its media, and its comments.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setDeleting(true)
    await onDelete()
  }

  return (
    <div className="flex flex-col h-full">
      {/* Back + title */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={handleBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
          <ChevronLeftIcon className="w-4 h-4" />
          Back
        </button>
        <div className="flex-1" />
        <StatusBadge status={status} />
        <button
          onClick={handleDelete}
          disabled={deleting}
          aria-label="Delete post"
          title="Delete post"
          className="p-2 rounded-lg text-gray-500 hover:text-red-500 hover:bg-red-500/10 disabled:opacity-50 transition-colors"
        >
          <TrashIcon />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-inset rounded-xl p-1 mb-4">
        {(['edit', 'comments'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
              tab === t ? 'bg-brand-teal text-brand-dark' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {t === 'comments' ? `Comments (${comments.reduce((a, c) => a + 1 + (c.replies?.length ?? 0), 0)})` : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* ── EDIT TAB ── */}
        {tab === 'edit' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
            {/* Left: form */}
            <div className="flex flex-col gap-4 min-w-0">
              {/* Post type + Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Post type */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Post Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {POST_TYPES.map(t => (
                      <button
                        key={t}
                        onClick={() => setPostType(t)}
                        aria-pressed={postType === t}
                        className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                          postType === t
                            ? 'bg-brand-teal/10 border-brand-teal text-brand-teal'
                            : 'bg-surface-inset border-border-muted text-gray-500 hover:border-border-strong'
                        }`}
                      >
                        {POST_TYPE_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    {STATUSES.map(s => (
                      <button
                        key={s}
                        onClick={() => setStatus(s)}
                        aria-pressed={status === s}
                        className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                          status === s
                            ? 'bg-brand-teal/10 border-brand-teal text-brand-teal'
                            : 'bg-surface-inset border-border-muted text-gray-500 hover:border-border-strong'
                        }`}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Platforms this post goes out on */}
              {!singlePlatform && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Publish to
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {platformOptions.map(p => {
                    const on = platforms.includes(p)
                    const isLast = on && platforms.length === 1
                    return (
                      <button
                        key={p}
                        onClick={() => togglePlatform(p)}
                        disabled={isLast}
                        aria-pressed={on}
                        title={isLast ? 'A post has to go out on at least one network' : undefined}
                        className={`py-2 rounded-lg text-sm font-medium border transition-all disabled:cursor-not-allowed ${
                          on
                            ? 'bg-brand-teal/10 border-brand-teal text-brand-teal'
                            : 'bg-surface-inset border-border-muted text-gray-500 hover:border-border-strong'
                        }`}
                      >
                        {PLATFORM_LABELS[p]}
                      </button>
                    )
                  })}
                </div>
              </div>
              )}

              {/* Caption — one per platform */}
              <div>
                <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Caption · <span className="text-brand-teal">{PLATFORM_LABELS[activePlatform]}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    {!singlePlatform && (
                    <button
                      onClick={copyToOtherPlatforms}
                      disabled={!activeCaption}
                      title="Copy this caption into the other platforms"
                      className="text-xs px-2.5 py-1 rounded-lg border border-border-muted text-gray-500 hover:border-brand-teal/50 hover:text-brand-teal disabled:opacity-30 transition-all"
                    >
                      Use everywhere
                    </button>
                    )}
                    <button
                      onClick={handleCopy}
                      disabled={!activeCaption}
                      aria-label="Copy caption to clipboard"
                      className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition-all ${
                        copied
                          ? 'bg-green-500/10 border-green-500/50 text-green-600'
                          : 'border-border-muted text-gray-500 hover:border-brand-teal/50 hover:text-brand-teal disabled:opacity-30'
                      }`}
                    >
                      <CopyIcon />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Platform tabs — every network is draftable, targeted ones are marked */}
                {!singlePlatform && (
                <div className="flex gap-1 bg-surface-inset rounded-xl p-1 mb-2">
                  {platformOptions.map(p => {
                    const targeted = platforms.includes(p)
                    return (
                      <button
                        key={p}
                        onClick={() => setActivePlatform(p)}
                        aria-pressed={activePlatform === p}
                        title={targeted ? undefined : `${PLATFORM_LABELS[p]} isn't selected under "Publish to" — this copy is saved but won't be scheduled`}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          activePlatform === p
                            ? 'bg-brand-teal text-brand-dark'
                            : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        {PLATFORM_LABELS[p]}
                        {captions[p] ? ' ·' : ''}
                        {!targeted && <span className="opacity-60"> (off)</span>}
                      </button>
                    )
                  })}
                </div>
                )}

                <textarea
                  value={activeCaption}
                  onChange={e => setActiveCaption(e.target.value)}
                  rows={5}
                  placeholder={`Write your ${PLATFORM_LABELS[activePlatform]} caption here…`}
                  className="w-full bg-surface-inset border border-border-muted rounded-xl px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-teal transition-colors resize-none"
                />
                <p className={`text-xs mt-1 text-right ${activeCaption.length > activeLimit ? 'text-red-600 font-medium' : 'text-gray-400'}`}>
                  {activeCaption.length.toLocaleString()} / {activeLimit.toLocaleString()} chars
                </p>
              </div>

              {/* Media */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Visuals ({(post.media ?? []).length} file{(post.media ?? []).length !== 1 ? 's' : ''})
                  {!singlePlatform && ' — shared across platforms'}
                </label>
                <MediaUploader
                  postId={post.id}
                  media={post.media ?? []}
                  onUploaded={onMediaChange}
                  onDeleted={onMediaChange}
                />
              </div>

              {/* Save */}
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-brand-teal text-brand-dark font-bold text-sm hover:bg-brand-teal-hover disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>

            {/* Right: live preview */}
            <div className="lg:sticky lg:top-0 flex flex-col gap-3">
              <p className="text-xs text-gray-600 text-center">
                Live preview — updates as you type
              </p>
              {!singlePlatform && (
                <div className="flex justify-center">
                  <PlatformToggle value={activePlatform} onChange={setActivePlatform} />
                </div>
              )}
              <PostPreview post={livePost} platform={activePlatform} authorName={groupLabel ?? undefined} />
            </div>
          </div>
        )}

        {/* ── COMMENTS TAB ── */}
        {tab === 'comments' && (
          <CommentThread
            comments={comments}
            loading={commentsLoading}
            onAdd={addComment}
            onDelete={deleteComment}
          />
        )}
      </div>
    </div>
  )
}

// ── Main Modal ─────────────────────────────────────────────────────────────────
interface PostModalProps {
  date: Date
  platform: Platform
  /** Networks the active panel allows; a single entry hides the platform controls. */
  platformOptions: Platform[]
  /** `group_slug` for posts created here — null for the main brand accounts. */
  groupSlug: string | null
  /** Group name shown in the preview, when the panel is a Facebook group. */
  groupLabel: string | null
  initialPosts: Post[]
  onClose: () => void
  onRefresh: () => Promise<void>
}

type View = { type: 'list' } | { type: 'create' } | { type: 'edit'; post: Post }

export default function PostModal({ date, platform, platformOptions, groupSlug, groupLabel, initialPosts, onClose, onRefresh }: PostModalProps) {
  const [view, setView] = useState<View>({ type: 'list' })
  const [creating, setCreating] = useState(false)
  const [newPostType, setNewPostType] = useState<PostType>('single')
  const [isEditDirty, setIsEditDirty] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const { showToast } = useToast()
  const confirm = useConfirm()

  const posts = initialPosts

  // Keep the open editor's media in sync as the parent refetches, without
  // clobbering in-progress caption/status/type edits (those live in PostEditor's own state).
  useEffect(() => {
    if (view.type !== 'edit') return
    const fresh = initialPosts.find(p => p.id === view.post.id)
    if (fresh && fresh.media !== view.post.media) {
      setView(v => v.type === 'edit' ? { type: 'edit', post: { ...v.post, media: fresh.media } } : v)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPosts])

  const requestClose = useCallback(async () => {
    if (isEditDirty) {
      const ok = await confirm({
        title: 'Discard unsaved changes?',
        description: 'You have edits that haven’t been saved yet.',
        confirmLabel: 'Discard',
        danger: true,
      })
      if (!ok) return
    }
    onClose()
  }, [isEditDirty, confirm, onClose])

  useEscapeKey(requestClose)
  useFocusTrap(dialogRef)

  const handleCreate = async () => {
    setCreating(true)
    try {
      const post = await createPost({
        date: format(date, DATE_KEY_FORMAT),
        // Starts on the network you're filtered to; add the others in the editor.
        // In a single-network panel there are no others, so it's fixed to that one.
        platforms: [platform],
        post_type: newPostType,
        captions: {},
        status: 'draft',
        group_slug: groupSlug,
      })
      if (post) {
        await onRefresh()
        setView({ type: 'edit', post: { ...post, media: [] } })
      }
    } catch {
      showToast('Could not create the post. Please try again.', { kind: 'error' })
    } finally {
      setCreating(false)
    }
  }

  const handleSave = async (post: Post, data: Partial<Post>) => {
    try {
      await updatePost(post.id, data)
      await onRefresh()
      setView({ type: 'edit', post: { ...post, ...data } })
      showToast('Post saved.', { kind: 'success' })
    } catch {
      showToast('Could not save changes. Please try again.', { kind: 'error' })
    }
  }

  const handleDelete = async (post: Post) => {
    try {
      await deletePost(post.id)
      await onRefresh()
      setView({ type: 'list' })
    } catch {
      showToast('Could not delete the post. Please try again.', { kind: 'error' })
    }
  }

  const handleMediaChange = () => {
    onRefresh()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden p-4 modal-backdrop"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) requestClose() }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-modal-title"
        className={`bg-surface rounded-2xl w-full min-w-0 ${view.type === 'edit' ? 'max-w-6xl' : 'max-w-lg'} max-h-[90vh] flex flex-col shadow-2xl border border-border modal-content transition-[max-width] duration-200`}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2 id="post-modal-title" className="text-lg font-bold text-gray-900">{format(date, 'EEEE, MMMM d')}</h2>
            <p className="text-xs text-gray-600 capitalize mt-0.5">{platform} · {posts.length} post{posts.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={requestClose}
            aria-label="Close"
            className="p-2 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-surface-hover transition-colors"
          >
            <XIcon />
          </button>
        </div>

        {/* Modal body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 py-4">
          {view.type === 'list' && (
            <div className="fade-in">
              <DayPostList
                posts={posts}
                onSelect={post => setView({ type: 'edit', post })}
                onNewPost={() => setView({ type: 'create' })}
              />
            </div>
          )}

          {view.type === 'create' && (
            <div className="fade-in flex flex-col gap-4">
              <button onClick={() => setView({ type: 'list' })} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
                <ChevronLeftIcon className="w-4 h-4" />
                Back
              </button>
              <div>
                <h3 className="text-base font-semibold mb-1">New {PLATFORM_LABELS[platform]} Post</h3>
                <p className="text-sm text-gray-600">for {format(date, 'MMMM d, yyyy')}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Post Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {POST_TYPES.map(t => (
                    <button
                      key={t}
                      onClick={() => setNewPostType(t)}
                      aria-pressed={newPostType === t}
                      className={`py-2.5 rounded-xl text-sm font-medium border transition-all ${
                        newPostType === t
                          ? 'bg-brand-teal/10 border-brand-teal text-brand-teal'
                          : 'bg-surface-inset border-border-muted text-gray-500 hover:border-border-strong'
                      }`}
                    >
                      {POST_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="w-full py-3 rounded-xl bg-brand-teal text-brand-dark font-bold text-sm hover:bg-brand-teal-hover disabled:opacity-50 transition-colors"
              >
                {creating ? 'Creating…' : 'Create Post'}
              </button>
            </div>
          )}

          {view.type === 'edit' && (
            <div className="fade-in h-full">
              <PostEditor
                post={view.post}
                filterPlatform={platform}
                platformOptions={platformOptions}
                groupLabel={groupLabel}
                onSave={data => handleSave(view.post, data)}
                onDelete={() => handleDelete(view.post)}
                onMediaChange={handleMediaChange}
                onBack={() => setView({ type: 'list' })}
                onDirtyChange={setIsEditDirty}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
