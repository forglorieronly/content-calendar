import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import type { Comment } from '../types'
import { useToast } from '../lib/toast'
import { useConfirm } from '../lib/confirm'

const AVATAR_COLORS = ['#13BDCE', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444']
const avatarColor = (name: string) =>
  AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]

function Avatar({ name }: { name: string }) {
  return (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-brand-dark"
      style={{ backgroundColor: avatarColor(name) }}
    >
      {name[0]?.toUpperCase()}
    </div>
  )
}

interface CommentInputProps {
  onSubmit: (author: string, content: string) => Promise<void>
  placeholder?: string
  compact?: boolean
  onCancel?: () => void
}

function CommentInput({ onSubmit, placeholder = 'Add a comment…', compact, onCancel }: CommentInputProps) {
  const [author, setAuthor] = useState(() => localStorage.getItem('cc_author') ?? '')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  const handleSubmit = async () => {
    if (!author.trim() || !content.trim()) return
    setLoading(true)
    localStorage.setItem('cc_author', author.trim())
    try {
      await onSubmit(author.trim(), content.trim())
      setContent('')
      onCancel?.()
    } catch {
      showToast('Could not post your comment. Please try again.', { kind: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${compact ? '' : 'mt-1'}`}>
      {!compact && (
        <input
          type="text"
          value={author}
          onChange={e => setAuthor(e.target.value)}
          placeholder="Your name"
          aria-label="Your name"
          className="w-full bg-surface-inset border border-border-muted rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-teal transition-colors"
        />
      )}
      <div className="flex gap-2">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit() }}
          placeholder={placeholder}
          aria-label="Comment text"
          rows={compact ? 1 : 2}
          className="flex-1 bg-surface-inset border border-border-muted rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-teal transition-colors resize-none"
        />
        <div className="flex flex-col gap-1">
          <button
            onClick={handleSubmit}
            disabled={loading || !author.trim() || !content.trim()}
            className="px-3 py-2 bg-brand-teal text-brand-dark rounded-lg text-xs font-bold disabled:opacity-40 hover:bg-brand-teal-hover transition-colors"
          >
            {loading ? '…' : 'Post'}
          </button>
          {onCancel && (
            <button onClick={onCancel} className="px-3 py-1 text-xs text-gray-500 hover:text-gray-900 transition-colors">
              Cancel
            </button>
          )}
        </div>
      </div>
      {!compact && <p className="text-xs text-gray-500">Tip: Ctrl+Enter to post</p>}
    </div>
  )
}

interface CommentNodeProps {
  comment: Comment
  depth: number
  onReply: (parentId: string, author: string, content: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

function CommentNode({ comment, depth, onReply, onDelete }: CommentNodeProps) {
  const [replying, setReplying] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { showToast } = useToast()
  const confirm = useConfirm()

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Delete this comment?',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setDeleting(true)
    try {
      await onDelete(comment.id)
    } catch {
      showToast('Could not delete the comment. Please try again.', { kind: 'error' })
      setDeleting(false)
    }
  }

  return (
    <div className={`flex gap-3 ${depth > 0 ? 'ml-8 mt-2' : 'mt-3'}`}>
      <Avatar name={comment.author_name} />
      <div className="flex-1 min-w-0">
        <div className="bg-surface-card rounded-xl px-3 py-2">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-semibold text-gray-900">{comment.author_name}</span>
            <span className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
        </div>

        <div className="flex items-center gap-3 mt-1 ml-2">
          <button
            onClick={() => setReplying(r => !r)}
            className="text-xs text-gray-500 hover:text-brand-teal transition-colors font-medium"
          >
            Reply
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-xs text-gray-500 hover:text-red-500 disabled:opacity-50 transition-colors"
          >
            Delete
          </button>
        </div>

        {replying && (
          <div className="mt-2">
            <CommentInput
              onSubmit={(author, content) => onReply(comment.id, author, content)}
              placeholder={`Reply to ${comment.author_name}…`}
              compact
              onCancel={() => setReplying(false)}
            />
          </div>
        )}

        {(comment.replies ?? []).map(reply => (
          <CommentNode
            key={reply.id}
            comment={reply}
            depth={depth + 1}
            onReply={onReply}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  )
}

interface Props {
  comments: Comment[]
  loading: boolean
  onAdd: (author: string, content: string, parentId?: string | null) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function CommentThread({ comments, loading, onAdd, onDelete }: Props) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Comments ({comments.reduce((acc, c) => acc + 1 + (c.replies?.length ?? 0), 0)})
      </h3>

      <CommentInput onSubmit={(a, c) => onAdd(a, c, null)} />

      {loading && (
        <div className="text-center py-6 text-gray-500 text-sm">Loading comments…</div>
      )}

      {!loading && comments.length === 0 && (
        <div className="text-center py-8 text-gray-500 text-sm">
          No comments yet. Be the first to leave feedback!
        </div>
      )}

      <div className="mt-2">
        {comments.map(comment => (
          <CommentNode
            key={comment.id}
            comment={comment}
            depth={0}
            onReply={(parentId, author, content) => onAdd(author, content, parentId)}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  )
}
