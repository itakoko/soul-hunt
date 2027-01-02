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
    accountCount: 0,
    authenticated: false,
    userId: null,
    authError: null,
    mode: 'anonymous-session; server-validated AI match learning'
  };

  let supabaseClient = null;
  let sdkPromise = null;
  let authPromise = null;

  function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === 'function') return Promise.resolve();
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4';
      script.async = true;
      script.onload = () => window.supabase && window.supabase.createClient
        ? resolve() : reject(new Error('Supabase SDK did not initialize'));
      script.onerror = () => reject(new Error('Supabase SDK could not be loaded'));
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  async function ensureAnonymousSession() {
    if (authPromise) return authPromise;
    authPromise = (async () => {
      await loadSupabaseSdk();
      if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
        });
      }
      let result = await supabaseClient.auth.getSession();
      if (result.error) throw result.error;
      let session = result.data && result.data.session;
      if (!session) {
        result = await supabaseClient.auth.signInAnonymously({
          options: { data: { app: 'soul-hunt', account_type: 'anonymous_player' } }
        });
        if (result.error) throw result.error;
        session = result.data && result.data.session;
      }
      if (!session || !session.user) throw new Error('Anonymous session was not created');
      cloudState.authenticated = !!session.user.is_anonymous;
      cloudState.userId = session.user.id;
      window.__SH_PLAYER_CLOUD__ = supabaseClient;
      window.__SH_PLAYER_ACCOUNT_ID__ = session.user.id;
      window.dispatchEvent(new Event('sh-player-account-ready'));
      cloudState.authError = null;
      return session;
    })();
    try {
      return await authPromise;
    } catch (error) {
      cloudState.authenticated = false;
      cloudState.userId = null;
      cloudState.authError = error && error.message ? error.message : String(error);
      throw error;
    } finally {
      authPromise = null;
    }
  }

  const PENDING_REPORTS_KEY = 'soulHunt.ai.pendingReports.v1';
  let pendingFlushBusy = false;
  function readPendingReports() {
    try {
      const value = JSON.parse(localStorage.getItem(PENDING_REPORTS_KEY) || '[]');
      return Array.isArray(value) ? value.filter(x => x && typeof x.matchId === 'string') : [];
    } catch (_) { return []; }
  }
  function writePendingReports(items) {
    try { localStorage.setItem(PENDING_REPORTS_KEY, JSON.stringify(items.slice(-30))); } catch (_) {}
  }
  async function submitPlayerMatch(result) {
    try {
      await ensureAnonymousSession();
      const response = await supabaseClient.functions.invoke('soul-hunt-ai-report', {
        body: {
          matchId: String(result.matchId || ''),
          winner: result.winner,
          aiAccounts: Array.isArray(result.aiAccounts) ? result.aiAccounts.filter(x => typeof x === 'string').slice(0, 4) : [],
          report: result.report && typeof result.report === 'object' ? result.report : {}
        }
      });
      if (response.error) {
        const message = String(response.error.message || response.error);
        const status = Number(response.error.status || response.error.context?.status || 0);
        if (status === 409 || /duplicate_match_report/i.test(message)) return true;
        throw response.error;
      }
      if (!response.data || response.data.ok !== true) throw new Error('Server did not confirm the AI match report');
      cloudState.authError = null;
      await sync();
      return true;
    } catch (error) {
      cloudState.authError = error && error.message ? error.message : String(error);
      console.warn('[SOUL HUNT] Player match report is queued for retry:', cloudState.authError);
      return false;
    }
  }
  async function recordPlayerMatch(result) {
    if (!result || !['survivor','hunter','draw'].includes(result.winner)) return false;
    const matchId = String(result.matchId || '');
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(matchId)) return false;
    const pending = readPendingReports();
    if (!pending.some(item => item.matchId === matchId)) {
      pending.push(JSON.parse(JSON.stringify(result)));
      writePendingReports(pending);
    }
    const ok = await submitPlayerMatch(result);
    if (ok) writePendingReports(readPendingReports().filter(item => item.matchId !== matchId));
    return ok;
  }
  async function flushPendingReports() {
    if (pendingFlushBusy) return;
    pendingFlushBusy = true;
    try {
      for (const item of readPendingReports()) {
        const ok = await submitPlayerMatch(item);
        if (!ok) break;
        writePendingReports(readPendingReports().filter(x => x.matchId !== item.matchId));
      }
    } finally { pendingFlushBusy = false; }
  }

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
      clueFragments: Number(row.clue_fragments || 0),
      clueTotalEarned: Number(row.clue_total_earned || 0),
      clueTotalSpent: Number(row.clue_total_spent || 0),
      shards: Number(row.shards || 0),
      shardTotalEarned: Number(row.shard_total_earned || 0),
      shardTotalSpent: Number(row.shard_total_spent || 0),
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
    let session = null;
    try { session = await ensureAnonymousSession(); } catch (_) {}
    try {
      const response = await fetch(TABLE_URL + '?select=*&order=id.asc', {
        method: 'GET',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + (session && session.access_token || SUPABASE_KEY)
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
      // Keep the one-time local AI launch purchase when the cloud seed predates
      // the survivor-purchase migration. Cloud-owned purchases remain authoritative
      // and are unioned rather than overwritten.
      let launchSeed = [];
      try {
        const backup = JSON.parse(localStorage.getItem(BACKUP_KEY) || 'null');
        if (backup && Array.isArray(backup.accounts)) launchSeed = backup.accounts;
      } catch (_) {}
      const seedById = new Map(launchSeed.map(account => [account.id, account]));
      const initialSurvivors = new Set(['itako','gambler','doctor','mercenary']);
      mapped.forEach(account => {
        const seed = seedById.get(account.id);
        if (!seed) return;
        account.inventory = account.inventory || {};
        account.inventory.characters = account.inventory.characters || {};
        const cloudOwned = Array.isArray(account.inventory.characters.survivor)
          ? account.inventory.characters.survivor : [];
        const seedOwned = Array.isArray(seed.inventory?.characters?.survivor)
          ? seed.inventory.characters.survivor : [];
        const launchOwned = seedOwned.filter(id => !initialSurvivors.has(id));
        account.inventory.characters.survivor = Array.from(new Set([...cloudOwned, ...launchOwned]));
        account.equipped = account.equipped || {};
        const seedEquipped = seed.equipped?.survivorCharacter;
        if (launchOwned.includes(seedEquipped) &&
            account.inventory.characters.survivor.includes(seedEquipped)) {
          account.equipped.survivorCharacter = seedEquipped;
        } else if (!account.inventory.characters.survivor.includes(account.equipped.survivorCharacter)) {
          account.equipped.survivorCharacter = launchOwned[0] || cloudOwned[0] || 'itako';
        }
      });
      api.accounts.splice(0, api.accounts.length, ...mapped);
      if (typeof api.save === 'function') api.save();

      cloudState.connected = true;
      cloudState.accountCount = rows.length;
      cloudState.lastSyncAt = Date.now();
      cloudState.error = null;
      window.dispatchEvent(new CustomEvent('soulhunt:ai-cloud-synced', {
        detail: { count: rows.length, lastSyncAt: cloudState.lastSyncAt, authenticated: cloudState.authenticated }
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
    getPlayerClient: async function () { await ensureAnonymousSession(); return supabaseClient; },
    sync,
    recordPlayerMatch,
    ensureAnonymousSession,
    getStatus: function () {
      return Object.assign({}, cloudState);
    }
  };

  sync().then(flushPendingReports);
  window.addEventListener('online', flushPendingReports);
  window.addEventListener('focus', function () {
    if (!cloudState.syncing) sync().then(flushPendingReports);
  });
})();
