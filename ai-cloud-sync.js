/* SOUL HUNT — Supabase cloud mirror for the persistent AI world */
(function () {
  'use strict';
  if (window.__SH_AI_CLOUD_SYNC_V1) return;
  window.__SH_AI_CLOUD_SYNC_V1 = true;

  const SUPABASE_URL = 'https://pbepbgnytxekfcldxbhz.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_wBwUYMu4fHxUcloCoTPd4w_Q84_6jaz';
  const BACKUP_KEY = 'soulHunt.aiAccounts.preCloud.v1';
  const TABLE_URL = SUPABASE_URL + '/rest/v1/soul_hunt_ai_accounts';

  const cloudState = {
    connected: false,
    syncing: false,
    lastSyncAt: null,
    error: null,
    accountCount: 0
  };

  function mapAccount(row) {
    return {
      id: row.id,
      name: row.name,
      version: 1,
      mainRole: row.main_role,
      rolePreference: row.role_preference || { survivor: 0.5, hunter: 0.5 },
      personality: row.personality || 'マイペース',
      traits: row.traits || {},
      strengths: row.strengths || [],
      weaknesses: row.weaknesses || [],
      skillRating: Number(row.skill_rating || 50),
      rankPoints: Number(row.rank_points || 0),
      level: Number(row.level || 1),
      xp: Number(row.xp || 0),
      stats: row.stats || {},
      roleStats: row.role_stats || { survivor: { matches: 0, wins: 0 }, hunter: { matches: 0, wins: 0 } },
      mastery: row.mastery || { survivor: {}, hunter: {} },
      currency: Number(row.currency || 0),
      inventory: row.inventory || { characters: { survivor: ['itako'], hunter: ['ivy'] }, outfits: [], accessories: [], pets: [], carryItems: [] },
      equipped: row.equipped || {},
      history: row.history || [],
      behaviorMemory: row.behavior_memory || {},
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      lastPlayedAt: row.last_played_at ? new Date(row.last_played_at).getTime() : null
    };
  }

  async function sync() {
    const api = window.SoulHuntAIAccounts;
    if (!api || !Array.isArray(api.accounts) || cloudState.syncing) return false;
    cloudState.syncing = true;
    cloudState.error = null;
    try {
      const response = await fetch(TABLE_URL + '?select=*&order=id.asc', {
        method: 'GET',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + SUPABASE_KEY
        },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('Cloud read failed (' + response.status + ')');
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length !== 500) {
        throw new Error('Expected 500 cloud accounts; received ' + (rows && rows.length));
      }

      try {
        if (!localStorage.getItem(BACKUP_KEY)) {
          localStorage.setItem(BACKUP_KEY, JSON.stringify({
            savedAt: Date.now(),
            accounts: api.accounts
          }));
        }
      } catch (_) {}

      const mapped = rows.map(mapAccount);
      api.accounts.splice(0, api.accounts.length, ...mapped);
      if (typeof api.save === 'function') api.save();

      cloudState.connected = true;
      cloudState.accountCount = rows.length;
      cloudState.lastSyncAt = Date.now();
      cloudState.error = null;
      window.dispatchEvent(new CustomEvent('soulhunt:ai-cloud-synced', {
        detail: { count: rows.length, lastSyncAt: cloudState.lastSyncAt }
      }));
      return true;
    } catch (error) {
      cloudState.connected = false;
      cloudState.error = error && error.message ? error.message : String(error);
      console.warn('[SOUL HUNT] AI cloud sync unavailable:', cloudState.error);
      return false;
    } finally {
      cloudState.syncing = false;
    }
  }

  window.SoulHuntAICloud = {
    sync,
    getStatus: function () {
      return Object.assign({}, cloudState);
    }
  };

  sync();
  window.addEventListener('focus', function () {
    if (!cloudState.syncing) sync();
  });
})();
