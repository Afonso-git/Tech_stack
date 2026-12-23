const REPO_URL = 'https://github.com/Afonso-git/Tech_stack'

export default function DemoBanner({ model, recordedAt }) {
  return (
    <div role="note" className="mb-4 rounded-2xl bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900 ring-1 ring-amber-200">
      <strong>Demo with recorded answers.</strong> No AI model is running here: each report is a real answer from{' '}
      {model}, recorded on {recordedAt}. To analyse your own logs with the live model,{' '}
      <a href={`${REPO_URL}#quick-start-with-docker`} className="font-semibold underline">
        run the project locally
      </a>
      .
    </div>
  )
}
