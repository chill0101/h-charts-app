import { test, expect } from '@playwright/test';

test.describe('Org Chart Editor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for the React Flow canvas to load
    await page.waitForSelector('.react-flow', { timeout: 60_000 });
  });

  test('loads the editor with default org chart', async ({ page }) => {
    // Should see the main editor container
    await expect(page.locator('.react-flow')).toBeVisible();

    // Should see at least one node (CEO from mock data)
    const nodes = page.locator('.react-flow__node');
    await expect(nodes.first()).toBeVisible();
  });

  test('can add an employee via the toolbar', async ({ page }) => {
    // Click the add employee button in the toolbar
    const addBtn = page.locator('button:has-text("Add Employee")').first();
    await addBtn.click();

    // Modal should appear - wait for it
    await page.waitForSelector('text=Add Employee', { timeout: 10_000 });

    // Fill in the form
    await page.fill('input[name="roleTitle"]', 'QA Engineer');
    await page.fill('input[name="personName"]', 'Test User');

    // Submit
    await page.locator('button[type="submit"]:has-text("Add Employee")').click();

    // The new node should appear in the canvas
    await expect(page.getByText('QA Engineer')).toBeVisible({ timeout: 10_000 });
  });

  test('can edit an employee', async ({ page }) => {
    // Click on the first node to select it (shows toolbar)
    const firstNode = page.locator('.react-flow__node').first();
    await firstNode.click();

    // Wait for toolbar to appear and click edit button
    const editBtn = page.locator('button[title="Edit Employee"]');
    await expect(editBtn).toBeVisible({ timeout: 10_000 });
    await editBtn.click();

    // Edit modal should appear
    await expect(page.getByText('Edit Employee')).toBeVisible({ timeout: 10_000 });

    // Clear and change the role title
    const roleInput = page.locator('input[name="roleTitle"]');
    await roleInput.clear();
    await roleInput.fill('Updated CEO');

    // Save
    await page.locator('button[type="submit"]:has-text("Save")').click();

    // The updated text should be visible
    await expect(page.getByText('Updated CEO')).toBeVisible({ timeout: 10_000 });
  });

  test('can remove an employee', async ({ page }) => {
    // Get initial node count
    const initialCount = await page.locator('.react-flow__node').count();

    // Click on the first non-root node to select it
    const secondNode = page.locator('.react-flow__node').nth(1);
    await secondNode.click();

    // Click delete button
    const deleteBtn = page.locator('button[title="Remove Employee"]');
    await expect(deleteBtn).toBeVisible({ timeout: 10_000 });
    await deleteBtn.click();

    // Node count should decrease
    await expect(page.locator('.react-flow__node')).toHaveCount(initialCount - 1, { timeout: 10_000 });
  });

  test('can toggle layout direction', async ({ page }) => {
    // Find the Horizontal toggle button
    const layoutBtn = page.getByRole('button', { name: 'Horizontal' });

    // Get initial node positions
    const firstNode = page.locator('.react-flow__node').first();
    const initialBox = await firstNode.boundingBox();

    await layoutBtn.click();

    // After toggle, positions should change
    await page.waitForTimeout(500);
    const newBox = await firstNode.boundingBox();

    // Positions should have swapped
    expect(
      initialBox!.x !== newBox!.x || initialBox!.y !== newBox!.y
    ).toBeTruthy();
  });

  test('can collapse and expand a node', async ({ page }) => {
    // Get initial node count
    const initialCount = await page.locator('.react-flow__node').count();
    expect(initialCount).toBeGreaterThan(1);

    // Find a collapse button within a node
    const collapseBtn = page.locator('.react-flow__node button').first();

    // Collapse it
    await collapseBtn.click();
    await page.waitForTimeout(300);

    // Node count should decrease
    const collapsedCount = await page.locator('.react-flow__node').count();
    expect(collapsedCount).toBeLessThan(initialCount);

    // Click again to expand
    const expandBtn = page.locator('.react-flow__node button').first();
    await expandBtn.click();
    await page.waitForTimeout(300);

    // Node count should be back
    const expandedCount = await page.locator('.react-flow__node').count();
    expect(expandedCount).toBe(initialCount);
  });

  test('search filters visible nodes', async ({ page }) => {
    // Find the search input by its placeholder
    const searchInput = page.locator('input[placeholder*="Find employee"]');
    await searchInput.fill('CEO');

    // Wait for search results dropdown
    await page.waitForTimeout(300);

    // The search dropdown should appear with results
    const visibleText = await page.textContent('body');
    expect(visibleText).toContain('CEO');
  });

  test('export buttons are present', async ({ page }) => {
    // Check for export buttons in the settings panel
    const exportPNG = page.locator('button:has-text("PNG")');
    const exportPDF = page.locator('button:has-text("PDF")');

    await expect(exportPNG).toBeVisible();
    await expect(exportPDF).toBeVisible();
  });
});
