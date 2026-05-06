import { useState, useRef, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import type { Post, Platform, PostType, PostStatus, PostMedia } from '../types'
import { POST_TYPE_LABELS, STATUS_LABELS } from '../types'
import { createPost, updatePost, deletePost, uploadMedia, deleteMedia } from '../hooks/usePosts'
import { useComments } from '../hooks/useComments'
import PostPreview from './PostPreview'
import CommentThread from './CommentThread'
import StatusBadge from './StatusBadge'

// ── Icons ──────────────────────────────────────────────────────────────────────
const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
    <path d="M18 6 6 18M6 6l12 12"/>
  </svg>
)
const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
)
const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
)
const CopyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
)
const UploadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
)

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

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      for (let i = 0; i < files.length; i++) {
        await uploadMedia(postId, files[i], media.length + i)
      }
      onUploaded()
    } catch (e) {
      alert('Upload failed. Check your Supabase storage bucket is set up.')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }, [media.length, postId])

  const handleDelete = async (m: PostMedia) => {
    if (!confirm(`Delete "${m.file_name}"?`)) return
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
            <div key={m.id} className="relative group rounded-lg overflow-hidden bg-[#1a1a1a] aspect-square">
              {m.file_type.startsWith('video/') ? (
                <video src={m.file_url} className="w-full h-full object-cover" />
              ) : (
                <img src={m.file_url} alt={m.file_name} className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => handleDownload(m)}
                  className="w-8 h-8 rounded-full bg-[#13BDCE] text-[#2C2C2C] flex items-center justify-center hover:bg-[#0fa8b8] transition-colors"
                  title="Download"
                >
                  <DownloadIcon />
                </button>
                <button
                  onClick={() => handleDelete(m)}
                  className="w-8 h-8 rounded-full bg-red-500/80 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
                  title="Delete"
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
            ? 'border-[#13BDCE] bg-[#13BDCE]/10'
            : 'border-[#333] hover:border-[#13BDCE]/60 hover:bg-[#1a1a1a]'
        }`}
      >
        <div className={`text-[#13BDCE] transition-transform ${dragOver ? 'scale-110' : ''}`}>
          {uploading ? (
            <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity=".25"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="#13BDCE"/>
            </svg>
          ) : <UploadIcon />}
        </div>
        <p className="text-sm text-gray-400 text-center">
          {uploading ? 'Uploading…' : 'Drop files here or click to upload'}
        </p>
        <p className="text-xs text-gray-600">Images & videos supported</p>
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
          className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#1e1e1e] hover:bg-[#252525] border border-[#333] hover:border-[#13BDCE]/50 transition-all group"
        >
          {/* Thumbnail */}
          <div className="w-14 h-14 rounded-lg bg-[#2a2a2a] overflow-hidden shrink-0 flex items-center justify-center">
            {post.media && post.media[0] ? (
              post.media[0].file_type.startsWith('video/') ? (
                <video src={post.media[0].file_url} className="w-full h-full object-cover" />
              ) : (
                <img src={post.media[0].file_url} alt="" className="w-full h-full object-cover" />
              )
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="1.5" className="w-6 h-6">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <path d="M21 15l-5-5L5 21"/>
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <StatusBadge status={post.status} />
              <span className="text-xs text-gray-500">{POST_TYPE_LABELS[post.post_type]}</span>
            </div>
            <p className="text-sm text-gray-300 truncate">{post.caption || 'No caption'}</p>
          </div>
          <svg viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" className="w-4 h-4 shrink-0 group-hover:stroke-[#13BDCE] transition-colors">
            <path d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      ))}
      <button
        onClick={onNewPost}
        className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-[#333] hover:border-[#13BDCE]/60 text-gray-500 hover:text-[#13BDCE] transition-all text-sm font-medium"
      >
        + Add Post
      </button>
    </div>
  )
}

// ── PostEditor ─────────────────────────────────────────────────────────────────
interface PostEditorProps {
  post: Post
  onSave: (data: Partial<Post>) => Promise<void>
  onDelete: () => Promise<void>
  onMediaChange: () => void
  onBack: () => void
}

function PostEditor({ post, onSave, onDelete, onMediaChange, onBack }: PostEditorProps) {
  const [caption, setCaption] = useState(post.caption)
  const [status, setStatus] = useState<PostStatus>(post.status)
  const [postType, setPostType] = useState<PostType>(post.post_type)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'edit' | 'preview' | 'comments'>('edit')
  const { comments, loading: commentsLoading, addComment, deleteComment } = useComments(post.id)

  const livePost: Post = { ...post, caption, status, post_type: postType }

  const handleSave = async () => {
    setSaving(true)
    await onSave({ caption, status, post_type: postType })
    setSaving(false)
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(caption)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Back + title */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
            <path d="M15 18l-6-6 6-6"/>
          </svg>
          Back
        </button>
        <div className="flex-1" />
        <StatusBadge status={status} />
        <button
          onClick={() => { if (confirm('Delete this post?')) onDelete() }}
          className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-colors"
        >
          <TrashIcon />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#1a1a1a] rounded-xl p-1 mb-4">
        {(['edit', 'preview', 'comments'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
              tab === t ? 'bg-[#13BDCE] text-[#2C2C2C]' : 'text-gray-400 hover:text-white'
            }`}
          >
            {t === 'comments' ? `Comments (${comments.reduce((a, c) => a + 1 + (c.replies?.length ?? 0), 0)})` : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* ── EDIT TAB ── */}
        {tab === 'edit' && (
          <div className="flex flex-col gap-4">
            {/* Post type */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Post Type</label>
              <div className="grid grid-cols-3 gap-2">
                {(['single', 'carousel', 'video'] as PostType[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setPostType(t)}
                    className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                      postType === t
                        ? 'bg-[#13BDCE]/10 border-[#13BDCE] text-[#13BDCE]'
                        : 'bg-[#1a1a1a] border-[#333] text-gray-400 hover:border-[#555]'
                    }`}
                  >
                    {POST_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Status</label>
              <div className="grid grid-cols-2 gap-2">
                {(['draft', 'in_review', 'approved', 'published'] as PostStatus[]).map(s => (
                  <button
                    key={s}
                    onClick={() => setStatus(s)}
                    className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                      status === s
                        ? 'bg-[#13BDCE]/10 border-[#13BDCE] text-[#13BDCE]'
                        : 'bg-[#1a1a1a] border-[#333] text-gray-400 hover:border-[#555]'
                    }`}
                  >
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Caption */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Caption</label>
                <button
                  onClick={handleCopy}
                  disabled={!caption}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition-all ${
                    copied
                      ? 'bg-green-500/10 border-green-500/50 text-green-400'
                      : 'border-[#333] text-gray-400 hover:border-[#13BDCE]/50 hover:text-[#13BDCE] disabled:opacity-30'
                  }`}
                >
                  <CopyIcon />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <textarea
                value={caption}
                onChange={e => setCaption(e.target.value)}
                rows={5}
                placeholder="Write your caption here…"
                className="w-full bg-[#1a1a1a] border border-[#333] rounded-xl px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#13BDCE] transition-colors resize-none"
              />
              <p className="text-xs text-gray-600 mt-1 text-right">{caption.length} chars</p>
            </div>

            {/* Media */}
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Visuals ({(post.media ?? []).length} file{(post.media ?? []).length !== 1 ? 's' : ''})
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
              className="w-full py-3 rounded-xl bg-[#13BDCE] text-[#2C2C2C] font-bold text-sm hover:bg-[#0fa8b8] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}

        {/* ── PREVIEW TAB ── */}
        {tab === 'preview' && (
          <div className="py-2">
            <p className="text-xs text-gray-500 text-center mb-4">
              Showing how this post will look on {post.platform === 'instagram' ? 'Instagram' : 'LinkedIn'}
            </p>
            <PostPreview post={livePost} />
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
  initialPosts: Post[]
  onClose: () => void
  onRefresh: () => void
}

type View = { type: 'list' } | { type: 'create' } | { type: 'edit'; post: Post }

export default function PostModal({ date, platform, initialPosts, onClose, onRefresh }: PostModalProps) {
  const [view, setView] = useState<View>({ type: 'list' })
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [creating, setCreating] = useState(false)
  const [newPostType, setNewPostType] = useState<PostType>('single')

  // Sync posts with fresh data from parent
  useEffect(() => { setPosts(initialPosts) }, [initialPosts])

  const handleCreate = async () => {
    setCreating(true)
    try {
      const post = await createPost({
        date: format(date, 'yyyy-MM-dd'),
        platform,
        post_type: newPostType,
        caption: '',
        status: 'draft',
      })
      if (post) {
        onRefresh()
        setView({ type: 'edit', post: { ...post, media: [] } })
      }
    } finally {
      setCreating(false)
    }
  }

  const handleSave = async (post: Post, data: Partial<Post>) => {
    await updatePost(post.id, data)
    const updated = { ...post, ...data }
    setPosts(prev => prev.map(p => p.id === post.id ? updated : p))
    setView({ type: 'edit', post: updated })
    onRefresh()
  }

  const handleDelete = async (post: Post) => {
    await deletePost(post.id)
    setPosts(prev => prev.filter(p => p.id !== post.id))
    setView({ type: 'list' })
    onRefresh()
  }

  const handleMediaChange = (_post: Post) => {
    onRefresh()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="bg-[#2C2C2C] rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl border border-[#383838] modal-content"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#383838] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">{format(date, 'EEEE, MMMM d')}</h2>
            <p className="text-xs text-gray-500 capitalize mt-0.5">{platform} · {posts.length} post{posts.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#333] transition-colors">
            <XIcon />
          </button>
        </div>

        {/* Modal body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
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
              <button onClick={() => setView({ type: 'list' })} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
                  <path d="M15 18l-6-6 6-6"/>
                </svg>
                Back
              </button>
              <div>
                <h3 className="text-base font-semibold mb-1">New {platform === 'instagram' ? 'Instagram' : 'LinkedIn'} Post</h3>
                <p className="text-sm text-gray-500">for {format(date, 'MMMM d, yyyy')}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Post Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['single', 'carousel', 'video'] as PostType[]).map(t => (
                    <button
                      key={t}
                      onClick={() => setNewPostType(t)}
                      className={`py-2.5 rounded-xl text-sm font-medium border transition-all ${
                        newPostType === t
                          ? 'bg-[#13BDCE]/10 border-[#13BDCE] text-[#13BDCE]'
                          : 'bg-[#1a1a1a] border-[#333] text-gray-400 hover:border-[#555]'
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
                className="w-full py-3 rounded-xl bg-[#13BDCE] text-[#2C2C2C] font-bold text-sm hover:bg-[#0fa8b8] disabled:opacity-50 transition-colors"
              >
                {creating ? 'Creating…' : 'Create Post'}
              </button>
            </div>
          )}

          {view.type === 'edit' && (
            <div className="fade-in h-full">
              <PostEditor
                post={view.post}
                onSave={data => handleSave(view.post, data)}
                onDelete={() => handleDelete(view.post)}
                onMediaChange={() => handleMediaChange(view.post)}
                onBack={() => setView({ type: 'list' })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
