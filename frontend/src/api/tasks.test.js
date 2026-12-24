import { beforeEach, describe, expect, it, vi } from 'vitest'

const { client } = vi.hoisted(() => ({
  client: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: { response: { use: vi.fn() } },
  },
}))

vi.mock('axios', () => ({
  default: { create: () => client },
}))

import { tasksApi } from './tasks'

describe('tasks API pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns task items with pagination metadata and sends filter parameters', async () => {
    const items = [{ _id: 'task-1', title: 'Release checklist' }]
    const pagination = { page: 2, limit: 25, total: 40, pages: 2 }
    client.get.mockResolvedValue({ data: { success: true, data: items, pagination } })

    await expect(tasksApi.list({
      page: 2,
      limit: 25,
      search: 'release',
      status: 'In Progress',
      priority: 'High',
    })).resolves.toEqual({ items, pagination })
    expect(client.get).toHaveBeenCalledWith('/tasks', {
      params: {
        page: 2,
        limit: 25,
        search: 'release',
        status: 'In Progress',
        priority: 'High',
      },
    })
  })

  it('requests dashboard statistics using local calendar day and timezone', async () => {
    const stats = {
      total: 130,
      completed: 40,
      inProgress: 30,
      pending: 60,
      highPriority: 20,
      mediumPriority: 70,
      lowPriority: 40,
      overdue: 12,
    }
    client.get.mockResolvedValue({ data: { success: true, data: stats } })
    await expect(tasksApi.stats()).resolves.toEqual(stats)
    const [url, options] = client.get.mock.calls[0]
    expect(url).toBe('/tasks/stats')
    expect(options.params.today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(options.params.timezone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it('rejects an incomplete statistics response instead of reporting misleading metrics', async () => {
    client.get.mockResolvedValue({ data: { success: true, data: { total: 130 } } })
    await expect(tasksApi.stats()).rejects.toThrow('The task API returned invalid statistics.')
  })
})
