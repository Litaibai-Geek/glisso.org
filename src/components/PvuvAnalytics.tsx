export function PvuvAnalytics(props: {
  siteId: string | undefined
  apiUrl?: string
}) {
  if (!props.siteId) {
    return null
  }

  return (
    <script
      defer
      src="https://www.pvuv.ai/f.js"
      data-site={props.siteId}
      data-api={props.apiUrl ?? "https://in.pvuv.ai"}
    />
  )
}
