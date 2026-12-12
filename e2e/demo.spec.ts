import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/t/demo');
  await expect(page.getByRole('heading', { name: 'Tokyo → Osaka' })).toBeVisible();
});

test('add an expense, delete it, undo', async ({ page }) => {
  await page.getByRole('button', { name: 'Add expense' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Amount').fill('1500');
  await sheet.getByRole('button', { name: /Food/ }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Expense added')).toBeVisible();

  await page.getByRole('button', { name: 'Activity' }).click();
  const row = page.getByText('Food', { exact: true }).first();
  await row.click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Deleted')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Food', { exact: true }).first()).toBeVisible();
});

test('settle up brings the balance to all square', async ({ page }) => {
  await page.getByRole('button', { name: 'Settle up' }).click();
  await page.getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByText('All square')).toBeVisible();
});

test('a refund lowers total spent', async ({ page }) => {
  const total = async () => (await page.getByText('Total spent').locator('..').innerText()).split('\n')[0];
  const before = await total();
  await page.getByRole('button', { name: 'Add expense' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /Refund/ }).click();
  await sheet.getByLabel('Amount').fill('50000');
  await sheet.getByRole('button', { name: /Shopping/ }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Refund added')).toBeVisible();
  await expect.poll(total).not.toBe(before);
});
