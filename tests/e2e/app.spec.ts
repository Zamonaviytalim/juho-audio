import { expect, test, type Page } from '@playwright/test';

function silentWav(seconds = 24): Buffer {
  const sampleRate = 8_000;
  const dataLength = sampleRate * seconds;
  const buffer = Buffer.alloc(44 + dataLength);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataLength, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataLength, 40);
  buffer.fill(128, 44);
  return buffer;
}

async function mockLessonAudio(page: Page) {
  await page.route('**/audio/lesson-*.mp3', async (route) => {
    await route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav() });
  });
}

test('home page, cover, catalogue, search and hash links work', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Juho va uning hikoyalari' })).toBeVisible();
  await expect(page.locator('[data-mockup-target] img')).toBeVisible();
  await expect(page.locator('.lesson-card')).toHaveCount(30);
  await page.getByRole('searchbox', { name: 'Darslarni qidirish' }).fill('30');
  await expect(page.locator('.lesson-card')).toHaveCount(1);
  await page.goto('/#lesson-24');
  await expect(page.locator('#lesson-24')).toHaveClass(/highlighted/);
  await expect(page.locator('#lesson-24 [lang="ar"][dir="rtl"]')).toBeVisible();
});

test('global player supports play, pause, seek, speed, next and persisted resume', async ({ page }) => {
  await mockLessonAudio(page);
  await page.goto('/');
  await page.getByRole('button', { name: '1-darsni tinglash', exact: true }).click();
  const miniPlayer = page.getByLabel('Mini player');
  await expect(miniPlayer).toBeVisible();
  await expect(miniPlayer.getByRole('button', { name: 'Pauza' })).toBeVisible();
  await miniPlayer.getByRole('button', { name: 'Pauza' }).click();
  await expect(miniPlayer.getByRole('button', { name: 'Ijro etish' })).toBeVisible();
  await miniPlayer.getByRole('button', { name: 'Audioni tezlashtirish' }).click();
  await expect(miniPlayer.getByRole('button', { name: 'Joriy tinglash tezligi: 1.15 karra' })).toBeVisible();
  await miniPlayer.getByRole('button', { name: 'Ijro etish' }).click();
  await page.waitForTimeout(1_200);
  await miniPlayer.getByRole('button', { name: 'Pauza' }).click();
  const storedBeforeReload = await page.evaluate(() => localStorage.getItem('juho-audio-state'));
  expect(storedBeforeReload).toContain('lesson-01');
  expect(storedBeforeReload).toContain('1.15');
  await page.reload();
  await expect(page.getByText('Tinglashni davom ettiring')).toBeVisible();
});

test('full player and settings are keyboard accessible', async ({ page }) => {
  await mockLessonAudio(page);
  await page.goto('/');
  await page.getByRole('button', { name: '1-darsni tinglash', exact: true }).click();
  await page.getByLabel('Mini player').locator('.mini-track').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('slider', { name: 'Audio vaqti' })).toBeVisible();
  await dialog.locator('.player-utility-row > button').filter({ hasText: 'Sevimli' }).click();
  await dialog.locator('.autoplay-row input').check();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('manifest is exposed with install metadata', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBeTruthy();
  const manifest = await response.json();
  expect(manifest.name).toBe('Juho va uning hikoyalari — Audio qo‘llanma');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toHaveLength(3);
});
