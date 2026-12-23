export async function api(url, body) {
  const options = body === undefined ? {} : {
    method: 'POST',
    headers: { 'X-Requested-With': 'kk', ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
    body: body instanceof FormData ? body : JSON.stringify(body)
  }
  const res = await fetch(`api/${url}`, options)
  const data = await res.json().catch(() => ({}))
  if (!data.success) {
    const error = new Error(data.error || 'Cannot reach server')
    error.status = res.status
    throw error
  }
  return data
}
