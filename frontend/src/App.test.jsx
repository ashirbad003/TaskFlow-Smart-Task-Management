import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { authApi, tasksApi } from './api/tasks'

vi.mock('./api/tasks', () => ({
  authApi: {
    currentUser: vi.fn(),
    logout: vi.fn(),
  },
  tasksApi: {
    list: vi.fn(),
    stats: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))

const makeTask = (number) => ({
  _id: `507f1f77bcf86cd79943${String(number).padStart(4, '0')}`,
  title: `Task ${number}`,
  status: 'Pending',
  priority: 'Medium',
  dueDate: null,
})

const renderTasksPage = () => render(
  <MemoryRouter initialEntries={['/tasks']}>
    <App />
  </MemoryRouter>,
)

describe('TaskFlow task pagination', () => {
  beforeEach(() => {
    authApi.currentUser.mockResolvedValue({ email: 'person@example.com' })
    tasksApi.stats.mockResolvedValue({
      total: 130,
      completed: 40,
      inProgress: 30,
      pending: 60,
      highPriority: 20,
      mediumPriority: 70,
      lowPriority: 40,
      overdue: 12,
    })
    tasksApi.list.mockImplementation(async ({ page }) => ({
      items: page === 1 ? Array.from({ length: 100 }, (_, index) => makeTask(index + 1)) : [makeTask(101)],
      pagination: { page, limit: 100, total: 101, pages: 2 },
    }))
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('loads later task pages and appends tasks without duplicating earlier results', async () => {
    const user = userEvent.setup()
    renderTasksPage()

    expect(await screen.findByRole('button', { name: 'Task 1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Task 101' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Load more tasks' }))

    expect(await screen.findByRole('button', { name: 'Task 101' })).toBeInTheDocument()
    expect(screen.getByText('Showing 101 of 101')).toBeInTheDocument()
    expect(tasksApi.list).toHaveBeenLastCalledWith({
      page: 2,
      search: '',
      status: undefined,
      priority: undefined,
    })
  })

  it('sends search and status filters to the server and starts again from page one', async () => {
    tasksApi.list.mockResolvedValue({
      items: [makeTask(1)],
      pagination: { page: 1, limit: 100, total: 1, pages: 1 },
    })
    const user = userEvent.setup()
    renderTasksPage()

    await screen.findByRole('button', { name: 'Task 1' })
    await user.click(screen.getByRole('combobox', { name: 'Filter by status' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'Completed')
    await user.type(screen.getByRole('textbox', { name: 'Search tasks' }), 'release')

    await waitFor(() => {
      expect(tasksApi.list).toHaveBeenLastCalledWith({
        page: 1,
        search: 'release',
        status: 'Completed',
        priority: undefined,
      })
    })
  })

  it('explains unavailable workspace statistics instead of presenting them as zero', async () => {
    tasksApi.list.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 100, total: 0, pages: 0 },
    })
    tasksApi.stats.mockRejectedValue(new Error('Statistics request failed.'))
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Workspace statistics are unavailable.')
  })
})
