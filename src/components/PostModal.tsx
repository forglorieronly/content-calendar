import { useRef, useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import type { Post, Platform, PostType, PostStatus, PostMedia, Captions } from '../types'
import {
  POST_TYPE_LABELS, STATUS_LABELS, PLATFORMS, PLATFORM_LABELS,
  CAPTION_LIMITS, captionFor, primaryPlatform,
} from '../types'
import { createPost, updatePost, deletePost, uploadMedia, deleteMedia } from '../hooks/usePosts'
import { useComments } from '../hooks/useComments'
import PostPreview from './PostPreview'
import CommentThread from './CommentThread'
import StatusBadge from './StatusBadge'
import {
  XIcon, TrashIcon, DownloadIcon, CopyIcon, UploadIcon,
  ChevronLeftIcon, ChevronRightIcon, ImagePlaceholderIcon, PLATFORM_ICONS,
} from './icons'
import { useToast } from '../lib/toast'
import { useConfirm } from '../lib/confirm'
import { useEscapeKey, useFocusTrap } from '../lib/useModalA11y'
import { useMediaQuery, WIDE_EDITOR_QUERY } from '../lib/useMediaQuery'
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

/** Only persist copy that was actually written, keeping the jsonb tidy. */
const toStoredCaptions = (draft: CaptionDraft): Captions =>
  PLATFORMS.reduce<Captions>((acc, p) => {
    if (draft[p]) acc[p] = draft[p]
    return acc
  }, {})

const samePlatforms = (a: Platform[], b: Platform[]) =>
  a.length === b.length && PLATFORMS.every(p => a.includes(p) === b.includes(p))

/** Shared styling for the selectable pill buttons (post type, status). */
const optionButton = (active: boolean, size = 'py-2 rounded-lg') =>
  `${size} text-sm font-medium border transition-all ${
    active
      ? 'bg-brand-teal-tint border-brand-teal text-brand-teal-hover'
      : 'bg-surface-inset border-border-muted text-ink-muted hover:border-border-strong hover:text-ink'
  }`

const fieldLabel = 'block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2'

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
            <div key={m.id} className="relative group rounded-lg overflow-hidden bg-surface-inset border border-border-muted aspect-square">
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
                  className="w-8 h-8 rounded-full bg-brand-teal-strong text-white flex items-center justify-center hover:bg-brand-teal-hover transition-colors"
                >
                  <DownloadIcon />
                </button>
                <button
                  onClick={() => handleDelete(m)}
                  aria-label={`Delete ${m.file_name}`}
                  title="Delete"
                  className="w-8 h-8 rounded-full bg-red-500/90 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <TrashIcon />
                </button>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1.5 py-1 text-xs text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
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
            ? 'border-brand-teal bg-brand-teal-tint'
            : 'border-border-strong hover:border-brand-teal hover:bg-surface-inset'
        }`}
      >
        <div className={`text-brand-teal-strong transition-transform ${dragOver ? 'scale-110' : ''}`}>
          {uploading ? (
            <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity=".25"/>
              <path d="M12 2a10 10 0 0 1 10 10"/>
            </svg>
          ) : <UploadIcon />}
        </div>
        <p className="text-sm text-ink-muted text-center">
          {uploading ? 'Uploading…' : 'Drop files here or click to upload'}
        </p>
        <p className="text-xs text-ink-faint">Images & videos supported</p>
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
  /** Chips show the copy for the platform the calendar is filtered by. */
  platform: Platform
  onSelect: (post: Post) => void
  onNewPost: () => void
}

function DayPostList({ posts, platform, onSelect, onNewPost }: DayPostListProps) {
  return (
    <div className="flex flex-col gap-2">
      {posts.map(post => (
        <button
          key={post.id}
          onClick={() => onSelect(post)}
          className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-surface-card hover:bg-surface-card-hover border border-border hover:border-brand-teal transition-all group"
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
              <ImagePlaceholderIcon className="w-6 h-6 text-ink-faint" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <StatusBadge status={post.status} />
              <span className="text-xs text-ink-faint">{POST_TYPE_LABELS[post.post_type]}</span>
              {(post.platforms ?? []).length > 1 && (
                <span className="flex items-center gap-1 text-ink-faint" title={post.platforms.map(p => PLATFORM_LABELS[p]).join(', ')}>
                  {post.platforms.map(p => {
                    const Icon = PLATFORM_ICONS[p]
                    return <Icon key={p} className="w-3 h-3" />
                  })}
                </span>
              )}
            </div>
            <p className="text-sm text-ink-muted truncate">{captionFor(post, platform) || 'No caption'}</p>
          </div>
          <ChevronRightIcon className="w-4 h-4 shrink-0 text-ink-faint group-hover:text-brand-teal-hover transition-colors" />
        </button>
      ))}
      <button
        onClick={onNewPost}
        className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-border-strong hover:border-brand-teal text-ink-muted hover:text-brand-teal-hover transition-all text-sm font-medium"
      >
        + Add Post
      </button>
    </div>
  )
}

// ── Preview panel ──────────────────────────────────────────────────────────────
interface PreviewPanelProps {
  post: Post
  platform: Platform
  onPlatformChange: (p: Platform) => void
  /** `panel` is the always-on side column; `tab` is the narrow-screen fallback. */
  variant: 'panel' | 'tab'
}

/**
 * All three platforms are always previewable, so you can draft copy for a network
 * before committing the post to it. Ones the post does not target yet are dimmed.
 */
function PreviewPanel({ post, platform, onPlatformChange, variant }: PreviewPanelProps) {
  const targeted = post.platforms ?? []
  return (
    <div className={variant === 'panel'
      ? 'flex flex-col min-h-0 h-full bg-surface-inset border border-border-muted rounded-2xl p-4'
      : 'flex flex-col gap-3 py-2'}
    >
      <div className="shrink-0 flex flex-col gap-3 mb-3">
        <p className="text-xs text-ink-faint text-center">Live preview — updates as you type</p>
        <div
          role="group"
          aria-label="Preview platform"
          className="flex items-center gap-1 bg-surface rounded-xl p-1 border border-border-muted"
        >
          {PLATFORMS.map(p => {
            const Icon = PLATFORM_ICONS[p]
            const active = p === platform
            const off = !targeted.includes(p)
            return (
              <button
                key={p}
                onClick={() => onPlatformChange(p)}
                aria-pressed={active}
                title={off ? `${PLATFORM_LABELS[p]} is not selected under "Publish To"` : undefined}
                className={`flex-1 flex items-center justify-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-brand-teal-strong text-white shadow-sm'
                    : `hover:text-ink hover:bg-surface-hover ${off ? 'text-ink-faint' : 'text-ink-muted'}`
                }`}
              >
                <Icon />
                {PLATFORM_LABELS[p]}
                {off && <span aria-hidden="true" className={active ? 'opacity-70' : 'opacity-60'}>·</span>}
              </button>
            )
          })}
        </div>
      </div>

      <div className={variant === 'panel' ? 'flex-1 min-h-0 overflow-y-auto pt-1' : ''}>
        <PostPreview post={post} platform={platform} />
      </div>
    </div>
  )
}

// ── PostEditor ─────────────────────────────────────────────────────────────────
interface PostEditorProps {
  post: Post
  /** The platform the calendar is currently filtered by — the preview opens on it. */
  filterPlatform: Platform
  onSave: (data: Partial<Post>) => Promise<void>
  onDelete: () => Promise<void>
  onMediaChange: () => void
  onBack: () => void
  onDirtyChange: (dirty: boolean) => void
}

function PostEditor({ post, filterPlatform, onSave, onDelete, onMediaChange, onBack, onDirtyChange }: PostEditorProps) {
  const [captions, setCaptions] = useState<CaptionDraft>(() => captionsOf(post))
  const [platforms, setPlatforms] = useState<Platform[]>(() => post.platforms ?? [])
  const [status, setStatus] = useState<PostStatus>(post.status)
  const [postType, setPostType] = useState<PostType>(post.post_type)
  const [activePlatform, setActivePlatform] = useState<Platform>(
    () => post.platforms?.includes(filterPlatform) ? filterPlatform : primaryPlatform(post)
  )
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'edit' | 'preview' | 'comments'>('edit')
  const { comments, loading: commentsLoading, addComment, deleteComment } = useComments(post.id)
  const confirm = useConfirm()

  // At >= 1024px the preview lives in its own column and can never be navigated
  // away from; below that it falls back to being a tab.
  const isWide = useMediaQuery(WIDE_EDITOR_QUERY)
  const tabs = isWide ? (['edit', 'comments'] as const) : (['edit', 'preview', 'comments'] as const)
  useEffect(() => {
    if (isWide && tab === 'preview') setTab('edit')
  }, [isWide, tab])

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
  const overLimit = activeCaption.length > activeLimit
  const commentCount = comments.reduce((a, c) => a + 1 + (c.replies?.length ?? 0), 0)

  useEffect(() => { onDirtyChange(isDirty) }, [isDirty, onDirtyChange])
  useEffect(() => () => onDirtyChange(false), [onDirtyChange])

  const setActiveCaption = (value: string) =>
    setCaptions(c => ({ ...c, [activePlatform]: value }))

  const applyToAllPlatforms = () =>
    setCaptions({ instagram: activeCaption, linkedin: activeCaption, facebook: activeCaption })

  const togglePlatform = (p: Platform) =>
    setPlatforms(current =>
      current.includes(p)
        // Keep at least one platform — a post with none would vanish from every filter.
        ? (current.length > 1 ? current.filter(x => x !== p) : current)
        : PLATFORMS.filter(x => current.includes(x) || x === p)
    )

  const handleSave = async () => {
    setSaving(true)
    await onSave({
      captions: toStoredCaptions(captions),
      platforms,
      status,
      post_type: postType,
    })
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
    <div className="flex flex-col h-full min-h-0">
      {/* Back + title */}
      <div className="flex items-center gap-3 mb-4 shrink-0">
        <button onClick={handleBack} className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors">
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
          className="p-2 rounded-lg text-ink-faint hover:text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
        >
          <TrashIcon />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-inset rounded-xl p-1 mb-4 shrink-0">
        {tabs.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t ? 'bg-brand-teal-strong text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t === 'comments' ? `Comments (${commentCount})` : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Form (left) + live preview (right, always mounted at >= lg) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(400px,460px)] gap-6">
        <div className="min-h-0 overflow-y-auto pr-1">
          {/* ── EDIT TAB ── */}
          {tab === 'edit' && (
            <div className="flex flex-col gap-4">
              {/* Platforms this post goes out on */}
              <div>
                <label className={fieldLabel}>Publish To</label>
                <div className="grid grid-cols-3 gap-2">
                  {PLATFORMS.map(p => {
                    const Icon = PLATFORM_ICONS[p]
                    const on = platforms.includes(p)
                    const isLast = on && platforms.length === 1
                    return (
                      <button
                        key={p}
                        onClick={() => togglePlatform(p)}
                        aria-pressed={on}
                        title={isLast ? 'A post must target at least one platform' : undefined}
                        className={`${optionButton(on)} flex items-center justify-center gap-2 ${isLast ? 'cursor-default' : ''}`}
                      >
                        <Icon />
                        {PLATFORM_LABELS[p]}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Post type */}
              <div>
                <label className={fieldLabel}>Post Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {POST_TYPES.map(t => (
                    <button key={t} onClick={() => setPostType(t)} aria-pressed={postType === t} className={optionButton(postType === t)}>
                      {POST_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status */}
              <div>
                <label className={fieldLabel}>Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {STATUSES.map(s => (
                    <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={optionButton(status === s)}>
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption — one per platform, following the preview switcher */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <label htmlFor="post-caption" className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                    Caption · <span className="text-brand-teal-hover">{PLATFORM_LABELS[activePlatform]}</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={applyToAllPlatforms}
                      disabled={!activeCaption}
                      title="Copy this caption into the other two platforms"
                      className="text-xs px-2.5 py-1 rounded-lg border border-border-strong text-ink-muted hover:border-brand-teal hover:text-brand-teal-hover disabled:opacity-30 transition-all"
                    >
                      Use for all
                    </button>
                    <button
                      onClick={handleCopy}
                      disabled={!activeCaption}
                      aria-label="Copy caption to clipboard"
                      className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition-all ${
                        copied
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                          : 'border-border-strong text-ink-muted hover:border-brand-teal hover:text-brand-teal-hover disabled:opacity-30'
                      }`}
                    >
                      <CopyIcon />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
                <textarea
                  id="post-caption"
                  value={activeCaption}
                  onChange={e => setActiveCaption(e.target.value)}
                  rows={7}
                  placeholder={`Write your ${PLATFORM_LABELS[activePlatform]} caption here…`}
                  className="w-full bg-surface-inset border border-border-muted rounded-xl px-3 py-2.5 text-sm text-ink placeholder-ink-faint focus:outline-none focus:border-brand-teal transition-colors resize-none"
                />
                <p className={`text-xs mt-1 text-right ${overLimit ? 'text-red-600 font-semibold' : 'text-ink-faint'}`}>
                  {activeCaption.length.toLocaleString()} / {activeLimit.toLocaleString()} chars
                </p>
              </div>

              {/* Media */}
              <div>
                <label className={fieldLabel}>
                  Visuals ({(post.media ?? []).length} file{(post.media ?? []).length !== 1 ? 's' : ''}) — shared across platforms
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
                className="w-full py-3 rounded-xl bg-brand-teal-strong text-white font-bold text-sm hover:bg-brand-teal-hover disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          )}

          {/* ── PREVIEW TAB (narrow screens only) ── */}
          {tab === 'preview' && !isWide && (
            <PreviewPanel
              post={livePost}
              platform={activePlatform}
              onPlatformChange={setActivePlatform}
              variant="tab"
            />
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

        {isWide && (
          <aside className="min-h-0">
            <PreviewPanel
              post={livePost}
              platform={activePlatform}
              onPlatformChange={setActivePlatform}
              variant="panel"
            />
          </aside>
        )}
      </div>
    </div>
  )
}

// ── Main Modal ─────────────────────────────────────────────────────────────────
interface PostModalProps {
  date: Date
  platform: Platform
  initialPosts: Post[]
  onClose: () => void
  onRefresh: () => Promise<void>
}

type View = { type: 'list' } | { type: 'create' } | { type: 'edit'; post: Post }

export default function PostModal({ date, platform, initialPosts, onClose, onRefresh }: PostModalProps) {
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
        // Starts on the platform you're browsing; add more from the editor.
        platforms: [platform],
        post_type: newPostType,
        captions: {},
        status: 'draft',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      style={{ backgroundColor: 'rgba(20,28,36,0.35)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) requestClose() }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-modal-title"
        className={`bg-surface rounded-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-border modal-content ${
          // The editor claims the full height on wide screens so the preview
          // column always has room to show a whole post.
          view.type === 'edit' ? 'max-w-6xl lg:h-[92vh]' : 'max-w-lg'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <h2 id="post-modal-title" className="text-lg font-bold text-ink">{format(date, 'EEEE, MMMM d')}</h2>
            <p className="text-xs text-ink-faint mt-0.5">
              {PLATFORM_LABELS[platform]} · {posts.length} post{posts.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={requestClose}
            aria-label="Close"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            <XIcon />
          </button>
        </div>

        {/* Modal body — the edit view manages its own scrolling so the two
            columns can scroll independently. */}
        <div className="flex-1 min-h-0 flex flex-col">
          {view.type === 'list' && (
            <div className="fade-in overflow-y-auto px-5 py-4">
              <DayPostList
                posts={posts}
                platform={platform}
                onSelect={post => setView({ type: 'edit', post })}
                onNewPost={() => setView({ type: 'create' })}
              />
            </div>
          )}

          {view.type === 'create' && (
            <div className="fade-in overflow-y-auto px-5 py-4 flex flex-col gap-4">
              <button onClick={() => setView({ type: 'list' })} className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors self-start">
                <ChevronLeftIcon className="w-4 h-4" />
                Back
              </button>
              <div>
                <h3 className="text-base font-semibold mb-1">New {PLATFORM_LABELS[platform]} Post</h3>
                <p className="text-sm text-ink-faint">for {format(date, 'MMMM d, yyyy')}</p>
              </div>
              <div>
                <label className={fieldLabel}>Post Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {POST_TYPES.map(t => (
                    <button
                      key={t}
                      onClick={() => setNewPostType(t)}
                      aria-pressed={newPostType === t}
                      className={optionButton(newPostType === t, 'py-2.5 rounded-xl')}
                    >
                      {POST_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="w-full py-3 rounded-xl bg-brand-teal-strong text-white font-bold text-sm hover:bg-brand-teal-hover disabled:opacity-50 transition-colors"
              >
                {creating ? 'Creating…' : 'Create Post'}
              </button>
            </div>
          )}

          {view.type === 'edit' && (
            <div className="fade-in flex-1 min-h-0 flex px-5 py-4">
              <div className="flex-1 min-w-0">
                <PostEditor
                  post={view.post}
                  filterPlatform={platform}
                  onSave={data => handleSave(view.post, data)}
                  onDelete={() => handleDelete(view.post)}
                  onMediaChange={handleMediaChange}
                  onBack={() => setView({ type: 'list' })}
                  onDirtyChange={setIsEditDirty}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
