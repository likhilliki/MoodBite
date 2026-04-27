import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('MoodBite User Journey', () => {
  test('should complete end-to-end user navigation flow', async ({ page }) => {
    // 1. Visit Onboarding
    await page.goto('/');
    await expect(page.getByText('MoodBite')).toBeVisible();
    await page.getByRole('button', { name: 'Continue with Google' }).click();

    // Axe Check 1
    const results1 = await new AxeBuilder({ page }).analyze();
    expect(results1.violations).toEqual([]);

    // 2. Dashboad
    await page.goto('/dashboard');
    await expect(page.getByText('Current Archetype')).toBeVisible();

    const results2 = await new AxeBuilder({ page }).analyze();
    expect(results2.violations).toEqual([]);

    // 3. Log a Meal
    await page.goto('/log');
    await expect(page.getByText('Log Meal')).toBeVisible();
    await page.getByRole('slider').fill('4');

    const results3 = await new AxeBuilder({ page }).analyze();
    expect(results3.violations).toEqual([]);

    await page.getByRole('button', { name: 'Analyze Meal' }).click();

    // 4. Perform a 2-Hour Check-in
    await page.goto('/checkin');
    await expect(page.getByText('Post-Meal Check-in')).toBeVisible();
    
    await expect(page.getByText('Energy', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Save Check-in' }).click();

    // 5. Check Gut Journal
    await page.goto('/journal');
    await expect(page.getByText('Weekly Insight')).toBeVisible();

    // 6. Settings
    await page.goto('/settings');
    await expect(page.getByText('Export Data (GDPR)')).toBeVisible();
  });
});
