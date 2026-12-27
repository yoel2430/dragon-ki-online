import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { AuthoritativeGameServer } from './server/gameServer.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  CombatActionRequest,
  DiscipleMode,
  DiscipleSlot,
  ItemId,
  RaceId,
  StatKey,
  TradeOffer,
  WishId,
  WsClientMessage,
  ZoneId,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const gameServer = new AuthoritativeGameServer();
  gameServer.start();

  // --- Authoritative REST API endpoints ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/events/active', (_req, res) => {
    res.json({ ok: true, event: gameServer.getActiveWorldEvent() });
  });

  app.post('/api/auth/character', (req, res) => {
    const { playerId, name, race, savedState } = req.body as {
      playerId?: string;
      name?: string;
      race?: RaceId;
      savedState?: Record<string, unknown>;
    };
    const result = gameServer.createOrLoadCharacter({ playerId, name, race, savedState });
    res.json({ ok: true, ...result });
  });

  app.get('/api/player/:id', (req, res) => {
    const player = gameServer.getPlayer(req.params.id);
    if (!player) {
      res.status(404).json({ ok: false, reason: 'Jugador no encontrado.' });
      return;
    }
    res.json({ ok: true, player });
  });

  app.post('/api/combat/action', (req, res) => {
    const payload = req.body as CombatActionRequest;
    if (!payload || !payload.playerId || !payload.action) {
      res.status(400).json({ ok: false, reason: 'Solicitud de combate inválida.' });
      return;
    }
    const result = gameServer.processCombatAction(payload);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/stats/upgrade', (req, res) => {
    const { playerId, stat } = req.body as { playerId?: string; stat?: StatKey };
    if (!playerId || !stat) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.upgradeStat(playerId, stat);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/charge/tick', (req, res) => {
    const { playerId, isCharging } = req.body as { playerId?: string; isCharging?: boolean };
    if (!playerId) {
      res.status(400).json({ ok: false });
      return;
    }
    res.json(gameServer.chargeTick(playerId, Boolean(isCharging)));
  });

  app.post('/api/loot/pickup', (req, res) => {
    const { playerId, lootId } = req.body as { playerId?: string; lootId?: string };
    if (!playerId || !lootId) {
      res.status(400).json({ ok: false });
      return;
    }
    res.json(gameServer.pickupLoot(playerId, lootId));
  });

  app.post('/api/quest/interact', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) {
      res.status(400).json({ ok: false });
      return;
    }
    res.json(gameServer.interactNpc(playerId));
  });

  app.post('/api/zone/travel', (req, res) => {
    const { playerId, targetZoneId } = req.body as {
      playerId?: string;
      targetZoneId?: ZoneId;
    };
    if (!playerId || !targetZoneId) {
      res.status(400).json({ ok: false, reason: 'Zona inválida.' });
      return;
    }
    const result = gameServer.travelZone(playerId, targetZoneId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/player/respawn', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) {
      res.status(400).json({ ok: false });
      return;
    }
    const result = gameServer.respawnPlayer(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/shop/buy', (req, res) => {
    const { playerId, itemId } = req.body as { playerId?: string; itemId?: ItemId };
    if (!playerId || !itemId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.buyShopItem(playerId, itemId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/inventory/equip', (req, res) => {
    const { playerId, itemId } = req.body as { playerId?: string; itemId?: ItemId };
    if (!playerId || !itemId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.toggleEquipItem(playerId, itemId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/equipment/upgrade', (req, res) => {
    const { playerId, itemId } = req.body as { playerId?: string; itemId?: ItemId };
    if (!playerId || !itemId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.upgradeEquipmentStar(playerId, itemId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/dragonball/collect', (req, res) => {
    const { playerId, ballId } = req.body as { playerId?: string; ballId?: string };
    if (!playerId || !ballId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.collectDragonBall(playerId, ballId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/shenlong/wish', (req, res) => {
    const { playerId, wishId } = req.body as { playerId?: string; wishId?: WishId };
    if (!playerId || !wishId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.summonWish(playerId, wishId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 12: Discípulo (Đệ Tử) ---
  app.post('/api/disciple/mode', (req, res) => {
    const { playerId, mode } = req.body as { playerId?: string; mode?: DiscipleMode };
    if (!playerId || !mode) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.setDiscipleMode(playerId, mode);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/disciple/customize', (req, res) => {
    const { playerId, name, race } = req.body as { playerId?: string; name?: string; race?: RaceId };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.customizeDisciple(playerId, { name, race });
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/disciple/upgrade', (req, res) => {
    const { playerId, stat } = req.body as { playerId?: string; stat?: StatKey };
    if (!playerId || !stat) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.upgradeDiscipleStat(playerId, stat);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/disciple/equip', (req, res) => {
    const { playerId, itemId } = req.body as { playerId?: string; itemId?: ItemId };
    if (!playerId || !itemId) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.equipDiscipleItem(playerId, itemId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/disciple/unequip', (req, res) => {
    const { playerId, slot } = req.body as { playerId?: string; slot?: DiscipleSlot };
    if (!playerId || !slot) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.unequipDiscipleSlot(playerId, slot);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 8 & 12: Fusión Pothala / Danza ---
  app.post('/api/fusion/pothala', (req, res) => {
    const { playerId, kind } = req.body as { playerId?: string; kind?: 'pothala' | 'dance' };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    const result = gameServer.triggerPothalaFusion(playerId, kind === 'dance' ? 'dance' : 'pothala');
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/fusion/cancel', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.cancelFusion(playerId));
  });

  // --- Fase 8 & 9: Social Snapshot (Party, Clan, Torneo, Comercio) ---
  app.get('/api/social/:playerId', (req, res) => {
    res.json({ ok: true, ...gameServer.getSocialSnapshot(req.params.playerId) });
  });

  app.post('/api/party/invite', (req, res) => {
    const { playerId, targetPlayerId } = req.body as { playerId?: string; targetPlayerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.inviteParty(playerId, targetPlayerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/party/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.leaveParty(playerId));
  });

  app.post('/api/clan/create', (req, res) => {
    const { playerId, name, tag } = req.body as { playerId?: string; name?: string; tag?: string };
    if (!playerId || !name || !tag) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.createClan(playerId, name, tag);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/join', (req, res) => {
    const { playerId, clanId } = req.body as { playerId?: string; clanId?: string };
    if (!playerId || !clanId) return void res.status(400).json({ ok: false });
    const result = gameServer.joinClan(playerId, clanId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.leaveClan(playerId));
  });

  app.post('/api/clan/donate', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.donateClan(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/chat', (req, res) => {
    const { playerId, text } = req.body as { playerId?: string; text?: string };
    if (!playerId || !text) return void res.status(400).json({ ok: false, reason: 'Mensaje vacío.' });
    const result = gameServer.sendClanChat(playerId, text);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 9: Torneo PvP ---
  app.post('/api/tournament/start', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.startTournament(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/tournament/strike', (req, res) => {
    const { playerId, power } = req.body as { playerId?: string; power?: 'normal' | 'heavy' };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.tournamentStrike(playerId, power === 'heavy' ? 'heavy' : 'normal');
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/tournament/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.leaveTournament(playerId));
  });

  // --- Fase 9: Comercio Seguro ---
  app.post('/api/trade/open', (req, res) => {
    const { playerId, partnerId } = req.body as { playerId?: string; partnerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.openTrade(playerId, partnerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/trade/offer', (req, res) => {
    const { playerId, offer } = req.body as { playerId?: string; offer?: TradeOffer };
    if (!playerId || !offer) return void res.status(400).json({ ok: false });
    const result = gameServer.updateTradeOffer(playerId, offer);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/trade/lock', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.lockTrade(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/trade/confirm', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.confirmTrade(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/trade/cancel', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.cancelTrade(playerId));
  });

  // --- Fase 15: Mazmorra Patrulla Roja, Escolta, Cofres Ocultos y Habitación del Tiempo ---
  app.get('/api/adventure/state/:playerId', (req, res) => {
    res.json(gameServer.getAdventureState(req.params.playerId));
  });

  app.post('/api/adventure/dungeon/start', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.startDungeon(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/dungeon/attack', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.attackDungeonWave(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/dungeon/claim', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.claimDungeonChest(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/dungeon/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    res.json(gameServer.leaveDungeon(playerId));
  });

  app.post('/api/adventure/escort/start', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.startEscort(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/escort/defend', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.defendEscortAmbush(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/chest/open', (req, res) => {
    const { playerId, chestId } = req.body as { playerId?: string; chestId?: string };
    if (!playerId || !chestId) return void res.status(400).json({ ok: false });
    const result = gameServer.openHiddenChest(playerId, chestId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/timechamber/toggle', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.toggleTimeChamber(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Excursión Dimensional en Tiempo Real (con Llave de Jefes Únicos) ---
  app.post('/api/excursion/enter', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.enterExcursion(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/excursion/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.leaveExcursion(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 16: Semillas del Ermitaño (Nv. 1–10) y Amuletos Temporales (Bùa - Bà Hạt Mít) ---
  app.post('/api/amulets/buy', (req, res) => {
    const { playerId, amuletId, durationKey } = req.body as {
      playerId?: string;
      amuletId?: AmuletId;
      durationKey?: AmuletDurationKey;
    };
    if (!playerId || !amuletId || !durationKey) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.buyAmulet(playerId, amuletId, durationKey);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/senzu/upgrade', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.upgradeSenzuLevel(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 17: 16 Sub-zonas, 26 Misiones Principales y Loot Tables ---
  app.post('/api/world/subzone/travel', (req, res) => {
    const { playerId, subZoneId } = req.body as { playerId?: string; subZoneId?: string };
    if (!playerId || !subZoneId) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.travelSubZone(playerId, subZoneId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/world/quest/complete', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.completeStoryQuest(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/world/bounty/complete', (req, res) => {
    const { playerId, bountyId } = req.body as { playerId?: string; bountyId?: string };
    if (!playerId || !bountyId) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.completeBounty(playerId, bountyId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  const server = http.createServer(app);

  // --- WebSocket Real-Time Multiplayer Sync ---
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws) => {
    const client = gameServer.registerSocket(ws);
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as WsClientMessage;
        if (msg.type === 'join' && msg.playerId && msg.zoneId) {
          gameServer.handleWsJoin(client, msg.playerId, msg.zoneId);
        } else if (msg.type === 'move' && msg.playerId && msg.position) {
          gameServer.handleWsMove(
            client,
            msg.playerId,
            msg.position,
            msg.rotationY,
            msg.isFlying,
            msg.isCharging,
          );
        }
      } catch {
        // Ignore malformed packets safely
      }
    });
    ws.on('close', () => {
      gameServer.unregisterSocket(client);
    });
  });

  // --- Vite middleware (dev) or static dist serving (prod) ---
  if (!isProd && fs.existsSync(path.resolve(__dirname, 'vite.config.ts'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Dragon Ki Online] Server ready at http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
