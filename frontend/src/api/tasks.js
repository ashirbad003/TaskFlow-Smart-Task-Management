import axios from 'axios'

const tasksBaseUrl = import.meta.env.VITE_TASKS_API_URL || (
  import.meta.env.DEV
    ? 'http://localhost:5000/api/tasks'
    : `${window.location.origin}/api/tasks`
)
const apiBaseUrl = tasksBaseUrl.replace(/\/tasks\/?$/, '').replace(/\/$/, '')
const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 60000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
})
let csrfToken = ''

apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
    window.dispatchEvent(new Event('taskflow:unauthorized'))
  }
  return Promise.reject(error)
})

function getMessage(error) {
  if (error.code === 'ECONNABORTED') {
    return 'The request took too long. Check that the API is responding and try again.'
  }

  if (!error.response) {
    return 'Could not reach the TaskFlow API. Check the configured API URL and try again.'
  }

  return error.response.data?.error?.message
    || error.response.data?.message
    || 'The request could not be completed.'
}

async function request(callback) {
  try {
    const response = await callback()
    return response.data?.data ?? response.data
  } catch (error) {
    const wrapped = new Error(getMessage(error), { cause: error })
    wrapped.status = error.response?.status
    throw wrapped
  }
}

async function ensureCsrfToken() {
  if (!csrfToken) {
    const data = await request(() => apiClient.get('/auth/csrf'))
    csrfToken = data.token
  }
  return csrfToken
}

async function mutate(callback) {
  const token = await ensureCsrfToken()
  return request(() => callback({ 'X-CSRF-Token': token }))
}

export const authApi = {
  currentUser: async () => {
    const data = await request(() => apiClient.get('/auth/me'))
    return data.user
  },
  register: async (credentials) => {
    const data = await mutate((headers) => apiClient.post('/auth/register', credentials, { headers }))
    csrfToken = ''
    return data.user
  },
  login: async (credentials) => {
    const data = await mutate((headers) => apiClient.post('/auth/login', credentials, { headers }))
    csrfToken = ''
    return data.user
  },
  logout: async () => {
    await mutate((headers) => apiClient.post('/auth/logout', undefined, { headers }))
    csrfToken = ''
  },
}

export const tasksApi = {
  list: async ({ page = 1, limit = 100, search = '', status, priority } = {}) => {
    let response
    try {
      response = await apiClient.get('/tasks', {
        params: {
          page,
          limit,
          ...(search ? { search } : {}),
          ...(status ? { status } : {}),
          ...(priority ? { priority } : {}),
        },
      })
    } catch (error) {
      const wrapped = new Error(getMessage(error), { cause: error })
      wrapped.status = error.response?.status
      throw wrapped
    }
    const items = response.data?.data
    const pagination = response.data?.pagination
    if (!Array.isArray(items) || !pagination) {
      throw new Error('The task API returned an invalid response.')
    }
    return { items, pagination }
  },
  stats: async () => {
    const now = new Date()
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    const stats = await request(() => apiClient.get('/tasks/stats', { params: { today, timezone } }))
    const fields = ['total', 'completed', 'inProgress', 'pending', 'highPriority', 'mediumPriority', 'lowPriority', 'overdue']
    if (!stats || fields.some((field) => !Number.isSafeInteger(stats[field]) || stats[field] < 0)) {
      throw new Error('The task API returned invalid statistics.')
    }
    return stats
  },
  create: (task) => mutate((headers) => apiClient.post('/tasks', task, { headers })),
  update: (id, task) => mutate((headers) => apiClient.patch(`/tasks/${id}`, task, { headers })),
  remove: (id) => mutate((headers) => apiClient.delete(`/tasks/${id}`, { headers })),
}
