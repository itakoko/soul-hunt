const { test, expect } = require('@playwright/test');
const path = require('path');

test('hunter match initializes four independent survivors without runtime errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => {
    playerRole = 'hunter';
    startMatch('flab');
  });
  await page.waitForFunction(() => !!window.soulHuntTeamState);
  await page.waitForTimeout(300);
  const result = await page.evaluate(() => ({
    ids: window.soulHuntTeamState.survivors.map(v => v.id),
    positions: [S, ALLY2, ALLY3, ALLY4].map(v => ({id:v.id,x:v.x,y:v.y,alive:v.alive,down:v.down})),
    camera: window.soulHuntCameraState
  }));
  expect(result.ids).toEqual(['s1','s2','s3','s4']);
  expect(result.positions.every(v => v.alive && Number.isFinite(v.x) && Number.isFinite(v.y))).toBeTruthy();
  expect(result.camera).toBeTruthy();
  expect(errors).toEqual([]);
});

test('hunter can grab a downed third or fourth survivor and show release control', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => {
    playerRole = 'hunter';
    startMatch('flab');
    HN.x = ALLY3.x;
    HN.y = ALLY3.y;
    ALLY3.hp = 0;
    ALLY3.down = true;
  });
  await page.waitForFunction(() => document.querySelector('#sh-action')?.style.display === 'block');
  const grab = page.locator('#sh-action');
  await expect(grab).toBeVisible();
  await expect(grab).toHaveText('ダウンを掴む');
  await grab.click();
  await page.waitForFunction(() => document.querySelector('#sh-release')?.style.display === 'block');
  await expect(page.locator('#sh-release')).toBeVisible();
  const carried = await page.evaluate(() => ALLY3.carried);
  expect(carried).toBeTruthy();
  expect(errors).toEqual([]);
});
