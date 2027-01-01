import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { AuthoritativeGameServer } from './server/gameServer.ts';
import {
  getActiveScheduledEvents,
  getGameClockState,
} from './src/shared/gameClock.ts';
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
    const { playerId, wishId, wishIds } = req.body as { playerId?: string; wishId?: WishId; wishIds?: WishId[] };
    if (!playerId || !wishId) {
      res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
      return;
    }
    const result = gameServer.summonWish(playerId, wishId, wishIds);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/transform/learn-scroll', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.learnUniqueTransformScroll(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/transform/unique-toggle', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.toggleUniqueTransform(playerId);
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
    const { playerId, name, tag, payWith } = req.body as { playerId?: string; name?: string; tag?: string; payWith?: 'zeni' | 'gems' };
    if (!playerId || !name || !tag) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.createClan(playerId, name, tag, payWith === 'gems' ? 'gems' : 'zeni');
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

  // --- Actividades Diarias: Cofres Ocultos y Habitación del Tiempo ---
  app.get('/api/adventure/state/:playerId', (req, res) => {
    res.json(gameServer.getAdventureState(req.params.playerId));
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

  app.post('/api/time-chamber/enter', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.enterTimeChamber(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/time-chamber/challenge-popo', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.challengeMrPopo(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/time-chamber/exit', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.exitTimeChamber(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/tower/deck', (req, res) => {
    const { playerId, deck } = req.body as {
      playerId?: string;
      deck?: 'ground' | 'karin' | 'kami';
    };
    if (!playerId || (deck !== 'ground' && deck !== 'karin' && deck !== 'kami')) {
      return void res.status(400).json({ ok: false, reason: 'Parámetros inválidos.' });
    }
    const result = gameServer.setTowerDeck(playerId, deck);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/adventure/goal/claim', (req, res) => {
    const { playerId, goalId } = req.body as { playerId?: string; goalId?: string };
    if (!playerId || !goalId) return void res.status(400).json({ ok: false });
    const result = gameServer.claimGoal(playerId, goalId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Excursión Dimensional & Cuartel Patrulla Roja 3D en Tiempo Real ---
  app.post('/api/excursion/enter', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.enterExcursion(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/red-ribbon/enter', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.enterRedRibbonRaid(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/raid-futuro/enter', (req, res) => {
    const { playerId, difficulty } = req.body as {
      playerId?: string;
      difficulty?: import('./src/shared/types.ts').RaidDifficultyId;
    };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.enterFutureRaid(playerId, difficulty ?? 'normal');
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/excursion/leave', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.leaveExcursion(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 16: Semillas del Ermitaño (Nv. 1–10) y Amuletos Temporales (Bùa - Bà Hạt Mít) ---
  app.get('/api/clock', (_req, res) => {
    const clock = getGameClockState();
    res.json({ ok: true, clock, activeScheduledEvents: getActiveScheduledEvents(clock) });
  });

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

  app.post('/api/senzu/harvest', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.harvestSenzuPlant(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Fase 17: 16 Sub-zonas, 26 Misiones Principales y Loot Tables ---
  app.post('/api/world/subzone/travel', (req, res) => {
    const { playerId, subZoneId, viaKarinTower } = req.body as {
      playerId?: string;
      subZoneId?: string;
      viaKarinTower?: boolean;
    };
    if (!playerId || !subZoneId) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.travelSubZone(playerId, subZoneId, Boolean(viaKarinTower));
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/world/quest/complete', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.completeStoryQuest(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/world/bounty/accept', (req, res) => {
    const { playerId, bountyId } = req.body as { playerId?: string; bountyId?: string };
    if (!playerId || !bountyId) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.acceptBounty(playerId, bountyId);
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

  app.post('/api/npc/gran-patriarca/unlock-limit', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) {
      return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    }
    const result = gameServer.unlockPowerLimit(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/shop/gems/buy', (req, res) => {
    const { playerId, offerId } = req.body as { playerId?: string; offerId?: string };
    if (!playerId || !offerId) {
      return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    }
    const result = gameServer.buyGemShopItem(playerId, offerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- NRO Skills, Master Books & Secret Scroll ---
  app.get('/api/master/books/:playerId', (req, res) => {
    const result = gameServer.getMasterBooks(req.params.playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/master/buy-book', (req, res) => {
    const { playerId, bookId, payWith } = req.body as { playerId?: string; bookId?: string; payWith?: 'zeni' | 'gems' };
    if (!playerId || !bookId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.buySkillBook(playerId, bookId, payWith === 'gems' ? 'gems' : 'zeni');
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/skills/learn-book', (req, res) => {
    const { playerId, bookId } = req.body as { playerId?: string; bookId?: string };
    if (!playerId || !bookId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.learnSkillBook(playerId, bookId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/skills/finish-book-instant', (req, res) => {
    const { playerId, skillId } = req.body as { playerId?: string; skillId?: string };
    if (!playerId || !skillId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.finishSkillBookInstant(playerId, skillId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/skills/craft-secret', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.craftSecretScroll(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Equipment Forge (+1..+8, Safeguard, Star Perforation, Gem Socketing) ---
  app.post('/api/forge/enhance', (req, res) => {
    const { playerId, itemId, useSafeguard } = req.body as { playerId?: string; itemId?: ItemId; useSafeguard?: boolean };
    if (!playerId || !itemId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.enhanceEquipment(playerId, itemId, Boolean(useSafeguard));
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/forge/perforate', (req, res) => {
    const { playerId, itemId } = req.body as { playerId?: string; itemId?: ItemId };
    if (!playerId || !itemId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.perforateEquipmentStar(playerId, itemId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/forge/socket', (req, res) => {
    const { playerId, itemId, gemColor } = req.body as { playerId?: string; itemId?: ItemId; gemColor?: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white' };
    if (!playerId || !itemId || !gemColor) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.socketEquipmentGem(playerId, itemId, gemColor);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/forge/buy-gem', (req, res) => {
    const { playerId, gemColor } = req.body as { playerId?: string; gemColor?: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white' };
    if (!playerId || !gemColor) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.buyStarGem(playerId, gemColor);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/forge/buy-safeguard', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.buySafeguardStone(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/uranai/craft', (req, res) => {
    const { playerId, recipeId } = req.body as { playerId?: string; recipeId?: string };
    if (!playerId || !recipeId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.craftSpecialEquipment(playerId, recipeId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/shenlong/toggle-aura', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false, reason: 'playerId requerido.' });
    const result = gameServer.toggleShenlongAura(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Metamoru / Potara Player Fusion & Copilot Support ---
  app.post('/api/fusion/learn-dance', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.learnFusionDance(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/fusion/request', (req, res) => {
    const { playerId, targetPlayerId, kind } = req.body as { playerId?: string; targetPlayerId?: string; kind?: 'dance' | 'pothala' };
    if (!playerId || !targetPlayerId) return void res.status(400).json({ ok: false, reason: 'Datos incompletos.' });
    const result = gameServer.requestPlayerFusion(playerId, targetPlayerId, kind === 'pothala' ? 'pothala' : 'dance');
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/fusion/respond', (req, res) => {
    const { playerId, requestId, accept } = req.body as { playerId?: string; requestId?: string; accept?: boolean };
    if (!playerId || !requestId) return void res.status(400).json({ ok: false });
    const result = gameServer.respondPlayerFusion(playerId, requestId, Boolean(accept));
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/fusion/copilot', (req, res) => {
    const { playerId, action } = req.body as { playerId?: string; action?: 'heal' | 'recharge_ki' | 'support_blast' };
    if (!playerId || !action) return void res.status(400).json({ ok: false });
    const result = gameServer.copilotSupportAction(playerId, action);
    res.status(result.ok ? 200 : 400).json(result);
  });

  // --- Clans (Bang Hội): Ranks, Senzu Donations, Leader Teleport, Dungeon & War ---
  app.post('/api/clan/promote', (req, res) => {
    const { playerId, targetMemberId, role } = req.body as { playerId?: string; targetMemberId?: string; role?: 'captain' | 'member' };
    if (!playerId || !targetMemberId || !role) return void res.status(400).json({ ok: false });
    const result = gameServer.promoteClanMember(playerId, targetMemberId, role);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/kick', (req, res) => {
    const { playerId, targetMemberId } = req.body as { playerId?: string; targetMemberId?: string };
    if (!playerId || !targetMemberId) return void res.status(400).json({ ok: false });
    const result = gameServer.kickClanMember(playerId, targetMemberId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/teleport-leader', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.teleportToClanLeader(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/senzu/request', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.requestClanSenzu(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/senzu/donate', (req, res) => {
    const { playerId, requestId } = req.body as { playerId?: string; requestId?: string };
    if (!playerId || !requestId) return void res.status(400).json({ ok: false });
    const result = gameServer.donateClanSenzu(playerId, requestId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/dungeon/red-ribbon', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.enterClanRedRibbonDungeon(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/war/join', (req, res) => {
    const { playerId } = req.body as { playerId?: string };
    if (!playerId) return void res.status(400).json({ ok: false });
    const result = gameServer.startOrJoinClanWar(playerId);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/clan/war/capture', (req, res) => {
    const { playerId, crystalId } = req.body as { playerId?: string; crystalId?: 'norte' | 'centro' | 'sur' };
    if (!playerId || !crystalId) return void res.status(400).json({ ok: false });
    const result = gameServer.captureClanWarCrystal(playerId, crystalId);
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
        } else if (msg.type === 'chat' && msg.playerId && msg.text) {
          gameServer.handleWsChat(client, msg.playerId, msg.channel, msg.text);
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
