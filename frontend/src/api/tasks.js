import axios from 'axios'

const tasksClient = axios.create({
  baseURL: import.meta.env.VITE_TASKS_API_URL || 'http://localhost:5000/api/tasks',
  timeout: 12000,
  headers: { Accept: 'application/json' },
})

function getMessage(error) {
  if (error.code === 'ECONNABORTED') {
    return 'The request took too long. Check that the API is responding and try again.'
  }

  if (!error.response) {
    return 'Could not reach the TaskFlow API. Make sure the backend is running at localhost:5000.'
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
    throw new Error(getMessage(error), { cause: error })
  }
}

export const tasksApi = {
  list: async () => {
    const tasks = await request(() => tasksClient.get('/'))
    return Array.isArray(tasks) ? tasks : []
  },
  create: (task) => request(() => tasksClient.post('/', task)),
  update: (id, task) => request(() => tasksClient.put(`/${id}`, task)),
  remove: (id) => request(() => tasksClient.delete(`/${id}`)),
}
