import { expect, type Locator, type Page } from '@playwright/test';

export function composer(page: Page): Locator {
  return page.getByRole('textbox', { name: /Ask in Sinhala or English/ });
}

/** Type a question in the composer and send it with Enter. */
export async function ask(page: Page, question: string): Promise<void> {
  const box = composer(page);
  await box.fill(question);
  await box.press('Enter');
}

/** The most recent assistant message, once it has finished loading. */
export async function lastAnswer(page: Page): Promise<Locator> {
  const msg = page.getByTestId('assistant-message').last();
  await expect(msg).toHaveAttribute('data-status', /done|error/, { timeout: 10_000 });
  return msg;
}

export async function selectRadio(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole('radio', { name, exact: typeof name === 'string' }).click();
}

/** Wait for web fonts so screenshots render Inter / Noto Sans Sinhala when available. */
export async function fontsReady(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]);
  });
}
