import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const makeTasks = () => Array.from({ length: 125 }, (_, index) => ({
  _id: `task-${index + 1}`,
  title: `Task ${String(index + 1).padStart(3, '0')}`,
  description: `Description ${index + 1}`,
  status: ['Pending', 'In Progress', 'Completed'][index % 3],
  priority: ['Low', 'Medium', 'High'][index % 3],
  dueDate: null,
}))

async function installApi(page) {
  const tasks = makeTasks()
  const controls = { failNextPageTwo: false }
  let user = null
  let nextId = tasks.length + 1

  await page.route('http://127.0.0.1:5000/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    const json = (status, data) => route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(data),
    })
    const success = (data, extra = {}) => json(200, { success: true, data, ...extra })

    if (path === '/api/auth/csrf' && request.method() === 'GET') {
      return success({ token: 'test-csrf-token' })
    }
    if (path === '/api/auth/me' && request.method() === 'GET') {
      return user ? success({ user }) : json(401, { success: false, error: { message: 'Authentication required.' } })
    }
    if (['/api/auth/register', '/api/auth/login'].includes(path) && request.method() === 'POST') {
      user = { id: 'test-user', email: request.postDataJSON().email }
      return json(path.endsWith('/register') ? 201 : 200, { success: true, data: { user } })
    }
    if (path === '/api/auth/logout' && request.method() === 'POST') {
      user = null
      return success({ message: 'Signed out.' })
    }
    if (path === '/api/tasks/stats' && request.method() === 'GET') {
      const completed = tasks.filter((task) => task.status === 'Completed').length
      return success({
        total: tasks.length,
        completed,
        inProgress: tasks.filter((task) => task.status === 'In Progress').length,
        pending: tasks.filter((task) => task.status === 'Pending').length,
        highPriority: tasks.filter((task) => task.priority === 'High').length,
        mediumPriority: tasks.filter((task) => task.priority === 'Medium').length,
        lowPriority: tasks.filter((task) => task.priority === 'Low').length,
        overdue: 0,
      })
    }
    if (path === '/api/tasks' && request.method() === 'GET') {
      const search = (url.searchParams.get('search') || '').toLowerCase()
      const status = url.searchParams.get('status')
      const priority = url.searchParams.get('priority')
      const filtered = tasks.filter((task) => (
        (!search || `${task.title} ${task.description}`.toLowerCase().includes(search))
        && (!status || task.status === status)
        && (!priority || task.priority === priority)
      ))
      const pageNumber = Number(url.searchParams.get('page') || 1)
      const limit = Number(url.searchParams.get('limit') || 100)
      if (pageNumber === 2 && controls.failNextPageTwo) {
        controls.failNextPageTwo = false
        return json(503, { success: false, error: { message: 'The test task page is temporarily unavailable.' } })
      }
      const items = filtered.slice((pageNumber - 1) * limit, pageNumber * limit)
      return json(200, {
        success: true,
        data: items,
        pagination: {
          page: pageNumber,
          limit,
          total: filtered.length,
          pages: Math.ceil(filtered.length / limit),
        },
      })
    }
    if (path === '/api/tasks' && request.method() === 'POST') {
      const task = { ...request.postDataJSON(), _id: `task-${nextId++}` }
      tasks.unshift(task)
      return json(201, { success: true, data: task })
    }
    const taskId = path.match(/^\/api\/tasks\/(task-\d+)$/)?.[1]
    if (taskId && request.method() === 'PATCH') {
      const index = tasks.findIndex((task) => task._id === taskId)
      if (index < 0) return json(404, { success: false, error: { message: 'Task not found.' } })
      tasks[index] = { ...tasks[index], ...request.postDataJSON() }
      return success(tasks[index])
    }
    if (taskId && request.method() === 'DELETE') {
      const index = tasks.findIndex((task) => task._id === taskId)
      if (index >= 0) tasks.splice(index, 1)
      return success({})
    }
    return json(404, { success: false, error: { message: 'Unexpected test API request.' } })
  })
  return controls
}

async function registerAccount(page) {
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Email address').fill('tester@example.com')
  await page.getByLabel('Password').fill('a-test-password-longer-than-12')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
}

test('registers, manages, filters, and paginates a task workspace', async ({ page }) => {
  const browserErrors = []
  page.on('pageerror', (error) => browserErrors.push(error.message))
  page.on('dialog', (dialog) => dialog.accept())
  const api = await installApi(page)
  await page.goto('/')
  const loginA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(loginA11y.violations).toEqual([])
  await registerAccount(page)

  const initialTotal = page.locator('.stat-item').first().locator('.stat-value')
  await expect(initialTotal).toHaveText('125')
  const dashboardA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(dashboardA11y.violations).toEqual([])

  await page.getByRole('button', { name: 'New task' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const dialogA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(dialogA11y.violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'New task' })).toBeFocused()

  await page.getByRole('button', { name: 'New task' }).click()
  await page.getByLabel('Task title').fill('Browser test task')
  await page.getByLabel('Description').fill('Created in an isolated browser test')
  await page.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByText('Task created.')).toBeVisible()

  await page.getByRole('link', { name: /View all tasks/ }).click()
  await expect(page.getByRole('heading', { name: 'All tasks' })).toBeVisible()
  await expect(page.getByText('Showing 100 of 126')).toBeVisible()
  api.failNextPageTwo = true
  await page.getByRole('button', { name: 'Load more tasks' }).click()
  await expect(page.getByRole('alert')).toHaveText('The test task page is temporarily unavailable.')
  await page.getByRole('button', { name: 'Load more tasks' }).click()
  await expect(page.getByText('Showing 126 of 126')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Task 125', exact: true })).toBeVisible()

  await page.getByRole('textbox', { name: 'Search tasks' }).fill('Task 125')
  await expect(page.getByRole('button', { name: 'Task 125', exact: true })).toBeVisible()
  await expect(page.getByText('Showing 1 of 1')).toBeVisible()
  await page.getByRole('textbox', { name: 'Search tasks' }).fill('')
  await page.getByLabel('Filter by status').selectOption('Completed')
  await expect(page.locator('.task-row')).toHaveCount(41)
  await page.getByRole('button', { name: 'Clear filters' }).click()

  await page.getByRole('button', { name: 'Edit Task 001' }).click()
  await page.getByLabel('Task title').fill('Edited browser task')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Task updated.')).toBeVisible()
  await page.getByRole('button', { name: 'Delete Edited browser task' }).click()
  await expect(page.getByText('Task deleted.')).toBeVisible()

  expect(browserErrors).toEqual([])
})

test('logs in, restores the session, and logs out', async ({ page }) => {
  await installApi(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await page.getByLabel('Email address').fill('tester@example.com')
  await page.getByLabel('Password').fill('a-test-password-longer-than-12')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out tester@example.com' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})

test('follows the system theme and persists an explicit theme choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await installApi(page)
  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const darkLoginA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(darkLoginA11y.violations).toEqual([])

  await page.getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('taskflow-theme'))).toBe('light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.getByLabel('Email address').fill('tester@example.com')
  await page.getByLabel('Password').fill('a-test-password-longer-than-12')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
  await page.getByRole('button', { name: 'Light' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const darkDashboardA11y = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(darkDashboardA11y.violations).toEqual([])
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
})

test('keeps the task workspace usable at supported viewport widths', async ({ page }) => {
  await installApi(page)
  await page.goto('/')
  await registerAccount(page)

  for (const width of [320, 375, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(page.getByRole('heading', { name: 'Workspace overview' })).toBeVisible()
  }
})
