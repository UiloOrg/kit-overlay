import { expect, test } from '@playwright/test';
import { captureStep } from '@uilo/test-utils/playwright';

test('浮层核心：定位、关闭、层级、命令式与容器', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.locator('#lab-title')).toBeVisible();
  await captureStep(page, testInfo, '01-entry', { selector: '#lab-title', kind: 'focus' });

  const checks: [string, string][] = [
    ['anchor', 'side=bottom'],
    ['dismiss', 'reasons=outside,escape'],
    ['zindex', 'base=1000'],
    ['imperative', 'imperative=ok'],
    ['container', 'container=ok'],
    ['scroll', 'scroll=ok'],
  ];

  for (const [id, expected] of checks) {
    await page.locator(`#run-${id}`).click();
    const output = page.locator(`#result-${id}`);
    await expect(output).toHaveAttribute('data-state', 'ready', { timeout: 10_000 });
    await expect(output).toContainText(expected);
    await expect(output).not.toContainText('ERROR:');
  }

  await captureStep(page, testInfo, '02-result', { selector: '#result-scroll', kind: 'after' });
  expect(errors).toEqual([]);
});
