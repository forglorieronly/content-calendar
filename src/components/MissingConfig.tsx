import { AlertIcon } from './icons'

export default function MissingConfig() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="max-w-md w-full flex flex-col items-center gap-3 text-center">
        <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center">
          <AlertIcon className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-white">Supabase isn't configured</h1>
        <p className="text-sm text-gray-400">
          This app needs <code className="text-brand-teal">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-brand-teal">VITE_SUPABASE_ANON_KEY</code> set at build time.
        </p>
        <div className="text-left text-sm text-gray-400 bg-surface-header border border-border rounded-xl p-4 mt-2 w-full">
          <p className="font-semibold text-gray-300 mb-2">On Vercel:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Project Settings → Environment Variables</li>
            <li>Add both keys (from your Supabase project's API settings)</li>
            <li>Redeploy — env vars only take effect on the next build</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
