import { test, expect } from '@playwright/test';

test.describe('Authentication UI', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows Sign In button when not authenticated', async ({ page }) => {
    const signInBtn = page.getByRole('navigation').getByRole('button', { name: 'Sign In' });
    await expect(signInBtn).toBeVisible();
  });

  test('opens auth modal with Welcome Back heading', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Welcome Back')).toBeVisible();
    await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
  });

  test('auth modal has OAuth buttons (GitHub and Google)', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('button', { name: /Continue with GitHub/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();
  });

  test('sign in view has email and password fields', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
  });

  test('can switch to Sign Up view', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Welcome Back')).toBeVisible();
    // Click "Sign Up" link at bottom
    await page.getByRole('button', { name: 'Sign Up' }).click();
    await expect(page.getByText('Create Account')).toBeVisible();
  });

  test('sign up view has email and password fields', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Sign Up' }).click();
    await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
    await expect(page.getByPlaceholder('Minimum 8 characters')).toBeVisible();
  });

  test('sign up view also has OAuth buttons', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Sign Up' }).click();
    await expect(page.getByRole('button', { name: /Continue with GitHub/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();
  });

  test('shows Forgot password link', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Forgot password?')).toBeVisible();
  });

  test('forgot password view shows reset form', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await page.getByText('Forgot password?').click();
    await expect(page.getByText('Reset Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send Reset Link' })).toBeVisible();
  });

  test('can navigate back from forgot password to sign in', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await page.getByText('Forgot password?').click();
    await expect(page.getByText('Reset Password')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Sign In' }).click();
    await expect(page.getByText('Welcome Back')).toBeVisible();
  });

  test('sign up password field has minLength validation', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await page.getByRole('button', { name: 'Sign Up' }).click();

    // Password field should have minLength=8 for browser validation
    const pwField = page.getByPlaceholder('Minimum 8 characters');
    await expect(pwField).toHaveAttribute('minlength', '8');
    await expect(pwField).toHaveAttribute('type', 'password');
  });

  test('can close auth modal with X button', async ({ page }) => {
    await page.getByRole('navigation').getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Welcome Back')).toBeVisible();

    // Click the X close button
    await page.locator('.fixed button').first().click();
    await expect(page.getByText('Welcome Back')).not.toBeVisible({ timeout: 2000 });
  });
});

test.describe('Access Denied Page', () => {
  test('shows access denied message', async ({ page }) => {
    await page.goto('/access-denied');
    await expect(page.getByText('Access Denied')).toBeVisible();
    await expect(page.getByText(/authorized user list/i)).toBeVisible();
  });

  test('shows no-email error for GitHub users without email', async ({ page }) => {
    await page.goto('/access-denied?reason=no-email&provider=github');
    await expect(page.getByText('Email Required')).toBeVisible();
    await expect(page.getByText(/GitHub/)).toBeVisible();
    await expect(page.getByText(/Keep my email addresses private/i)).toBeVisible();
  });

  test('shows generic no-email error for non-GitHub OAuth', async ({ page }) => {
    await page.goto('/access-denied?reason=no-email&provider=oauth');
    await expect(page.getByText('Email Required')).toBeVisible();
    await expect(page.getByText(/OAuth account does not have a public email/)).toBeVisible();
  });

  test('has back to home link', async ({ page }) => {
    await page.goto('/access-denied');
    const homeLink = page.getByRole('link', { name: /Back to Home/i });
    await expect(homeLink).toBeVisible();
    await expect(homeLink).toHaveAttribute('href', '/');
  });
});

test.describe('Auth Code Error Page', () => {
  test('shows default error message when no params', async ({ page }) => {
    await page.goto('/auth/auth-code-error');
    await expect(page.getByText('Authentication Error')).toBeVisible();
    await expect(page.getByText(/Something went wrong/)).toBeVisible();
  });

  test('shows error_description when provided', async ({ page }) => {
    await page.goto('/auth/auth-code-error?error=test&error_description=The+link+has+expired');
    await expect(page.getByText('Authentication Error')).toBeVisible();
    await expect(page.getByText('The link has expired')).toBeVisible();
  });

  test('shows access denied message for access_denied error', async ({ page }) => {
    await page.goto('/auth/auth-code-error?error=access_denied');
    await expect(page.getByText(/expired or already been used/)).toBeVisible();
  });

  test('has back to home link', async ({ page }) => {
    await page.goto('/auth/auth-code-error');
    const homeLink = page.getByRole('link', { name: /Back to Home/i });
    await expect(homeLink).toBeVisible();
    await expect(homeLink).toHaveAttribute('href', '/');
  });
});

test.describe('Board (unauthenticated)', () => {
  test('shows kanban column headings', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Todo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'In Progress' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Done' })).toBeVisible();
  });

  test('activity icon does not show Error state for fresh page', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);
    // The activity indicator with "Task abandoned" tooltip should not be present
    const activityError = page.locator('[title="Task abandoned"]');
    await expect(activityError).toHaveCount(0);
  });
});
