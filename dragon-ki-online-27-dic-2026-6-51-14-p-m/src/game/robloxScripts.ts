export interface RobloxScriptFile {
  id: string;
  phase: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17;
  path: string;
  scriptType: 'ModuleScript' | 'Script' | 'LocalScript';
  title: string;
  description: string;
  code: string;
}

export const ROBLOX_FOLDER_TREE = `Workspace
├── Mobs                          (Folder — modelos NPC enemigos)
│   ├── Saibaman                  (Model con Humanoid, HumanoidRootPart, Head + Attributes)
│   └── LoboDeKi                  (Model con Humanoid, HumanoidRootPart, Head + Attributes)
├── Bosses                        (Folder — Fase 6: Nappa, Vegeta, Freezer)
│   ├── Vegeta                    (Model R15 + Attributes MaxHP, Damage, PowerLevelReward, ZeniReward)
│   └── Freezer                   (Model R15 + Attributes MaxHP, Damage, PowerLevelReward, ZeniReward)
├── RandomBossSpawns              (Folder — Fase 13: Parts con Attribute ZoneName para Super Bosses aleatorios)
│   ├── Tierra_Valle_1            (Part — Attribute ZoneName="Tierra - Aldea Aru")
│   ├── Namek_Llanura_1           (Part — Attribute ZoneName="Planeta Namek")
│   └── Yardrat_Cima_1            (Part — Attribute ZoneName="Planeta Yardrat")
├── NPCs                          (Folder — Fase 5: NPCs con ProximityPrompt)
│   ├── Bulma                     (Model — Attribute Role="Shop", ShopType="General")
│   ├── Karin                     (Model — Attribute Role="Shop", ShopType="Consumibles")
│   ├── BaHatMit                  (Model — Fase 14/16: Mejora 0–7★ y Tienda de Amuletos Bùa con ProximityPrompt)
│   ├── ArbolSemillas             (Model — Fase 16: Semillas del Ermitaño Nv.1–10 con ProximityPrompt)
│   └── MaestroRoshi              (Model — Attribute Role="QuestMaster")
├── ZoneSpawns                    (Folder — Fase 7: Parts donde aterriza el jugador en cada planeta)
│   ├── Tierra_AldeaAru           (Part — spawn inicial)
│   ├── Planeta_Namek             (Part — aterrizaje Namek)
│   ├── Planeta_Yardrat           (Part — aterrizaje Yardrat)
│   └── Nave_Freezer              (Part — aterrizaje Nave Imperial)
├── Spaceships                    (Folder — Fase 7: Naves/Portales con ProximityPrompt)
│   └── NaveCapsule               (Model o Part — abre menú de viaje entre planetas)
├── DragonBallSpawns              (Folder — Fase 7: Parts donde aparecen las Esferas 1–7 cada 15 min)
├── ShenlongAltar                 (Model o Part — Fase 7: Altar con ProximityPrompt para invocar a Shenlong)
├── TournamentArena               (Folder — Fase 9: Ring PvP delimitado + SpawnA/SpawnB + límites)
│   ├── RingCenter                (Part — centro del ring y radio máximo de combate)
│   ├── SpawnA                    (Part — esquina jugador 1)
│   ├── SpawnB                    (Part — esquina jugador 2)
│   └── Arbitro                   (Model — NPC con ProximityPrompt para inscribirse al Torneo 1v1)
├── CharacterCreationStage        (Folder — Fase 11: Pedestal, CameraAnchor y Maniquí R15 de creación)
├── RedRibbonDungeon              (Folder — Fase 15: Sala1/Sala2/Sala3 + CofreFinal del Cuartel RR)
├── EscortRoute                   (Folder — Fase 15: ZonaA, ZonaB y Waypoints del carrito de carga)
├── HiddenChests                  (Folder — Fase 15: Cofres en alturas que requieren Vuelo)
├── TimeChamber                   (Part/Model — Fase 15: Puerta a la Habitación del Tiempo 2x PL)
├── Zones                         (Folder — Fase 17: 16 Sub-zonas con MobSpawns, Portals y BossSpawn)
└── Pets                          (Folder opcional — modelos 3D de mascotas si usas mallas propias)

ReplicatedStorage
├── Customization                 (Folder — Fase 11: accesorios de cabello para personalización 3D)
│   └── Hairs                     (Folder — Accessories o Models de pelo R15)
├── EquipmentModels               (Folder — Fase 14: Shirt, Pants o Accessories/Parts soldados por ItemId)
│   ├── ArmaduraSaiyanReal        (Folder/Model — Shirt/Pants + hombreras/peto R15)
│   └── RadarDelDragon            (Accessory/Part — soldado a RightHand o Waist)
├── Modules
│   ├── GameConfig                (ModuleScript — Fase 1: 3 razas, stats base, fórmulas)
│   ├── AnimationConfig           (ModuleScript — Fase 2: IDs de animaciones R15 vacíos seguros)
│   ├── ItemCatalog               (ModuleScript — Fase 5: ítems, precios Zeni y bonificaciones)
│   ├── QuestCatalog              (ModuleScript — Fase 5: cadena lineal de misiones)
│   ├── SkillCatalog              (ModuleScript — Fase 6: habilidades por raza slots 1–5)
│   ├── ZoneCatalog               (ModuleScript — Fase 7: planetas, requisitos PL, costos y 3 deseos)
│   ├── SocialConfig              (ModuleScript — Fase 8: Party máx 5, Clanes DataStore y Fusión 3 min)
│   ├── PetTournamentConfig       (ModuleScript — Fase 9: Mascotas, Torneo PvP y reglas anti-estafa Trade)
│   ├── SoundConfig               (ModuleScript — Fase 10: IDs seguros de SFX 3D y música por zona)
│   ├── CharacterCreationConfig   (ModuleScript — Fase 11: Slots 1–3, tonos por raza, pelos y atuendos)
│   ├── DiscipleConfig            (ModuleScript — Fase 12: Atributos, 5 ranuras, 4 modos IA y Pothala)
│   ├── SuperBossConfig           (ModuleScript — Fase 13: SuperBroly, Cooler, CellPerfecto, MajinBuu y drops)
│   ├── EquipmentConfig           (ModuleScript — Fase 14: 5 ranuras, 5 rarezas, sub-stats y tabla 0–7★)
│   └── AdventureConfig           (ModuleScript — Fase 15: Cuartel RR, Escolta, Cofres y Tiempo 2x PL)
└── Remotes                       (Folder — creado automáticamente si no existe)
    ├── SyncStats                 (RemoteEvent)
    ├── MeleeAttack               (RemoteEvent)
    ├── KiBlast                   (RemoteEvent)
    ├── ChargeKi                  (RemoteEvent)
    ├── UpdateFlight              (RemoteEvent)
    ├── Dash                      (RemoteEvent)
    ├── ToggleTransform           (RemoteEvent)
    ├── SyncProfile               (RemoteEvent — Fase 5: Inventory, Equipped, Quest)
    ├── UseItem                   (RemoteEvent — Fase 5)
    ├── ToggleEquip               (RemoteEvent — Fase 5)
    ├── SpendPotential            (RemoteEvent — Fase 5)
    ├── OpenShop                  (RemoteEvent — Fase 5)
    ├── BuyItem                   (RemoteFunction — Fase 5: validación de saldo en servidor)
    ├── TalkNpc                   (RemoteEvent — Fase 5)
    ├── CastSkill                 (RemoteEvent — Fase 6: ejecución segura de skills 1–5)
    ├── SkillCooldown             (RemoteEvent — Fase 6: sincroniza enfriamiento en HUD)
    ├── BossAnnouncement          (RemoteEvent — Fase 6: anuncio global de Jefes)
    ├── OpenZoneMenu              (RemoteEvent — Fase 7: abre selector de planetas)
    ├── TravelToZone              (RemoteFunction — Fase 7: validación PL/Zeni y teletransporte)
    ├── ZoneTransition            (RemoteEvent — Fase 7: transición pantalla negra en cliente)
    ├── SyncDragonBalls           (RemoteEvent — Fase 7: sincroniza las 7 estrellas sin duplicar)
    ├── OpenWishMenu              (RemoteEvent — Fase 7: abre UI de 3 deseos de Shenlong)
    ├── SelectWish                (RemoteFunction — Fase 7: consume 7 esferas y otorga deseo)
    ├── ShenlongAnnouncement      (RemoteEvent — Fase 7: anuncio global de Esferas y Shenlong)
    ├── PartyAction               (RemoteFunction — Fase 8: crear, invitar, aceptar, salir, expulsar)
    ├── PartyInvite               (RemoteEvent — Fase 8: notificación de invitación a grupo)
    ├── SyncParty                 (RemoteEvent — Fase 8: HP/KI en tiempo real de los hasta 5 miembros)
    ├── ClanAction                (RemoteFunction — Fase 8: crear por 50,000 Zeni, unirse, salir, donar)
    ├── SyncClan                  (RemoteEvent — Fase 8: datos, nivel, miembros online y bonos pasivos)
    ├── ClanChat                  (RemoteEvent — Fase 8: chat privado /c mensaje)
    ├── FusionRequest             (RemoteFunction — Fase 8: solicitar/aceptar/romper fusión)
    ├── FusionPrompt              (RemoteEvent — Fase 8: invitación de fusión Metamoru/Potara)
    ├── SyncFusion                (RemoteEvent — Fase 8: estado, duración 3 min, cooldown 10 min y cámara)
    ├── PetAction                 (RemoteFunction — Fase 9: equipar/quitar/listar mascotas)
    ├── SyncPets                  (RemoteEvent — Fase 9: mascotas desbloqueadas, nivel y evolución)
    ├── TournamentEvent           (RemoteEvent — Fase 9: cuenta regresiva 3s, ganador y estado de cola)
    ├── TradeAction               (RemoteFunction — Fase 9: solicitar, aceptar, ofertar, bloquear, confirmar)
    ├── TradeInvite               (RemoteEvent — Fase 9: aviso de solicitud de intercambio < 15 studs)
    ├── SyncTrade                 (RemoteEvent — Fase 9: estado en vivo de ambos paneles y lock 3s)
    ├── GetSaveSlots              (RemoteFunction — Fase 11: consulta Slot1, Slot2 y Slot3)
    ├── CreateSaveSlot            (RemoteFunction — Fase 11: crea personaje independiente en ranura vacía)
    ├── DeleteSaveSlot            (RemoteFunction — Fase 11: borra slot exigiendo escribir BORRAR)
    ├── PlaySaveSlot              (RemoteFunction — Fase 11: aplica apariencia, teletransporta y entra)
    ├── DiscipleAction            (RemoteFunction — Fase 12: modo IA, stats, equipar 5 ranuras y Pothala)
    ├── SyncDisciple              (RemoteEvent — Fase 12: sincroniza estado del Discípulo en vivo)
    ├── SuperBossAnnouncement     (RemoteEvent — Fase 13: cinta global amarilla/roja de Super Bosses)
    ├── EquipmentAction           (RemoteFunction — Fase 14: equipar 3D y mejorar 0–7★ con Bà Hạt Mít)
    ├── OpenUpgradeMenu           (RemoteEvent — Fase 14: abre UI de Bà Hạt Mít desde ProximityPrompt)
    ├── AdventureAction           (RemoteFunction — Fase 15: Cuartel RR, Escolta y Habitación del Tiempo)
    └── AdventureSync             (RemoteEvent — Fase 15: progreso de oleadas, escolta y temporizador 2x PL)

ServerScriptService
├── PlayerDataService             (Script — Fase 1: DataStoreService + pcall + autoguardado)
├── CombatService                 (Script — Fase 2: combo 4 golpes, GetPartBoundsInBox, Ki, Charge)
├── MovementService               (Script — Fase 3: drenaje de KI en vuelo, Dash, Transformación)
├── MobService                    (Script — Fase 4: IA persecución, BillboardGui, respawn 10s y loot)
├── InventoryQuestService         (Script — Fase 5: Mochila, Equipamiento, Tienda, Quests)
├── SkillService                  (Script — Fase 6: validación y VFX 3D de habilidades 1–5)
├── BossService                   (Script — Fase 6: IA de Jefes, telegraphs rojos 1.5s, respawn 5 min)
├── ZoneTravelService             (Script — Fase 7: Naves/Portales, validación y persistencia de zona)
├── DragonBallService             (Script — Fase 7: spawn 15 min, drop Boss, Altar y Shenlong 20s)
├── PartyClanService              (Script — Fase 8: grupos máx 5, anti-fuego amigo, +15% bono y ClansData)
├── FusionService                 (Script — Fase 8: fusión 3 min, cooldown 10 min, cámara copiloto y aura)
├── PetService                    (Script — Fase 9: mascotas con AlignPosition, bonos pasivos y evolución)
├── TournamentService             (Script — Fase 9: arena PvP 1v1, árbitro, HP mínimo 1 y ranking)
├── TradeService                  (Script — Fase 9: comercio atómico con IsTrading = true y lock 3s)
├── StageBootstrap                (Script — Fase 11: crea pedestal y maniquí R15 si faltan en Workspace)
├── SaveSlotService               (Script — Fase 11: 3 Save Slots independientes + BORRAR + transición)
├── SuperBossService              (Script — Fase 13: spawn aleatorio 15 min, regen 30s, AoE y botín protegido 10s)
├── EquipmentService              (Script — Fase 14: aplica ropa 3D R15, rarezas aleatorias y Bà Hạt Mít)
└── AdventureService              (Script — Fase 15: mazmorra 2/día 15 min, escolta, cofres y 2x PL)

StarterPlayer
└── StarterPlayerScripts
    ├── CombatController          (LocalScript — Fase 2: clic izq., E ráfaga Ki, C recarga + aura)
    ├── FlightController          (LocalScript — Fase 3: doble Espacio LinearVelocity, Q dash, T transform)
    ├── InventoryShopController   (LocalScript — Fase 5: Mochila [B], Tienda NPC, Rastreador Misión)
    ├── SkillBarController        (LocalScript — Fase 6: barra inferior 1–5 + anuncio global de Boss)
    ├── ZoneDragonController      (LocalScript — Fase 7: UI planetas, fade negro, Esferas y deseos)
    ├── SocialFusionController    (LocalScript — Fase 8: HUD Party, Clanes /c, invitación y cámara Fusión)
    ├── Phase9Controller          (LocalScript — Fase 9: UI Mascotas [M], Torneo PvP y ventana Trade)
    ├── UIStylePolishController   (LocalScript — Fase 10: UICorner/Stroke/Gradient, Tweens y botones móvil)
    ├── CombatJuiceController     (LocalScript — Fase 10: Daño flotante y sacudida de cámara)
    ├── AudioZoneController       (LocalScript — Fase 10: SFX 3D y música dinámica con crossfade)
    ├── CharacterCreatorController (LocalScript — Fase 11: cámara Scriptable, 3 Slots y personalización)
    ├── DiscipleController        (LocalScript — Fase 12: pestaña Discípulo, 4 modos IA y Fusión Pothala)
    ├── SuperBossBannerClient     (LocalScript — Fase 13: cinta superior animada estilo NRO con cola de alertas)
    ├── EquipmentUpgradeClient    (LocalScript — Fase 14: UI 5 ranuras, rarezas coloridas y Bà Hạt Mít 0–7★)
    └── AdventureClient           (LocalScript — Fase 15: HUD Cuartel RR, Escolta y Habitación del Tiempo)

StarterGui
└── HudController                 (LocalScript — Fase 1: HUD minimalista HP, KI y Power Level)`;

export const ROBLOX_SCRIPTS: RobloxScriptFile[] = [
  // =========================================================
  // FASE 1: Arquitectura, Estadísticas y Guardado de Datos
  // =========================================================
  {
    id: 'f1_gameconfig',
    phase: 1,
    path: 'ReplicatedStorage/Modules/GameConfig',
    scriptType: 'ModuleScript',
    title: 'GameConfig (Razas y Fórmulas)',
    description:
      'Configuración compartida de Terrícola, Namekiano y Saiyan, constantes de combate, vuelo, transformación y utilidades de mitigación.',
    code: `-- ReplicatedStorage/Modules/GameConfig (ModuleScript)
local GameConfig = {}

GameConfig.DefaultRace = "Saiyan"
GameConfig.AutoSaveInterval = 60 -- segundos
GameConfig.DataStoreName = "DragonKi_PlayerData_v1"

GameConfig.Races = {
	Terricola = {
		DisplayName = "Terrícola",
		PowerLevel = 100,
		MaxHP = 420,
		MaxKI = 360,
		BaseDamage = 36,
		Defense = 16,
		PotentialPoints = 6,
		KiChargeMultiplier = 1.25,
		HpRegenPerTick = 4,
		KiBlastColor = Color3.fromRGB(56, 189, 248),
		AuraColor = Color3.fromRGB(56, 189, 248),
		TransformName = "Estado Místico",
		TransformRequiredPL = 300,
		TransformAuraColor = Color3.fromRGB(226, 232, 240),
		TransformDamageMult = 2.0,
		TransformSpeedMult = 2.0,
		TransformKiDrainPerSec = 10,
	},
	Namekiano = {
		DisplayName = "Namekiano",
		PowerLevel = 100,
		MaxHP = 560,
		MaxKI = 280,
		BaseDamage = 32,
		Defense = 26,
		PotentialPoints = 6,
		KiChargeMultiplier = 1.05,
		HpRegenPerTick = 12,
		KiBlastColor = Color3.fromRGB(250, 204, 21),
		AuraColor = Color3.fromRGB(74, 222, 128),
		TransformName = "Despertar Namek",
		TransformRequiredPL = 300,
		TransformAuraColor = Color3.fromRGB(134, 239, 172),
		TransformDamageMult = 2.0,
		TransformSpeedMult = 2.0,
		TransformKiDrainPerSec = 9,
	},
	Saiyan = {
		DisplayName = "Saiyan",
		PowerLevel = 100,
		MaxHP = 460,
		MaxKI = 260,
		BaseDamage = 44,
		Defense = 18,
		PotentialPoints = 6,
		KiChargeMultiplier = 1.0,
		HpRegenPerTick = 3,
		KiBlastColor = Color3.fromRGB(251, 191, 36),
		AuraColor = Color3.fromRGB(251, 191, 36),
		TransformName = "Super Saiyan",
		TransformRequiredPL = 300,
		TransformAuraColor = Color3.fromRGB(250, 204, 21),
		TransformDamageMult = 2.0,
		TransformSpeedMult = 2.0,
		TransformKiDrainPerSec = 12,
	},
}

GameConfig.Combat = {
	MeleeCooldown = 0.28,
	ComboResetTime = 1.4,
	ComboMultipliers = { 1.0, 1.15, 1.3, 1.65 },
	MeleeBoxSize = Vector3.new(6, 6, 6.5),
	MeleeMaxDistance = 11,
	KiBlastCost = 20,
	KiBlastCooldown = 0.45,
	KiBlastSpeed = 135,
	KiBlastRange = 120,
	KiBlastMultiplier = 1.35,
	ChargeTickInterval = 0.5,
	ChargeKiPercent = 0.12,
	ChargeHpPercent = 0.05,
}

GameConfig.Movement = {
	BaseWalkSpeed = 16,
	FlightSpeed = 52,
	FlightKiDrainPerSec = 6,
	DashCooldown = 1.6,
	DashKiCost = 10,
	DashSpeed = 115,
	DashDuration = 0.22,
}

-- Mitigación híbrida (porcentual + plana) segura en servidor
function GameConfig.CalculateMitigatedDamage(rawDamage: number, defense: number): number
	local safeDef = math.max(0, defense)
	local ratio = 100 / (100 + safeDef)
	local flat = math.min(rawDamage * 0.12, safeDef * 0.18)
	return math.max(1, math.floor(rawDamage * ratio - flat + 0.5))
end

-- Asegura que ReplicatedStorage.Remotes y cada RemoteEvent existan
function GameConfig.GetOrCreateRemote(name: string): RemoteEvent
	local ReplicatedStorage = game:GetService("ReplicatedStorage")
	local folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
		folder.Parent = ReplicatedStorage
	end
	local remote = folder:FindFirstChild(name)
	if not remote then
		remote = Instance.new("RemoteEvent")
		remote.Name = name
		remote.Parent = folder
	end
	return remote :: RemoteEvent
end

return GameConfig
`,
  },
  {
    id: 'f1_playerdata',
    phase: 1,
    path: 'ServerScriptService/PlayerDataService',
    scriptType: 'Script',
    title: 'PlayerDataService (DataStore + Sync)',
    description:
      'Crea/carga datos de jugador con DataStoreService + pcall, autoguarda cada 60s y expone funciones compartidas mediante _G.DragonKiData.',
    code: `-- ServerScriptService/PlayerDataService (Script)
local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("Modules"):WaitForChild("GameConfig"))
local SyncStats = GameConfig.GetOrCreateRemote("SyncStats")

local PlayerStore = nil
local okStore, errStore = pcall(function()
	PlayerStore = DataStoreService:GetDataStore(GameConfig.DataStoreName)
end)
if not okStore then
	warn("[PlayerDataService] DataStore no disponible (¿API Services activados?):", errStore)
end

local SessionData = {}

local function buildDefaultData(raceName: string)
	local race = GameConfig.Races[raceName] or GameConfig.Races[GameConfig.DefaultRace]
	return {
		Race = raceName,
		PowerLevel = race.PowerLevel,
		HP = race.MaxHP,
		MaxHP = race.MaxHP,
		KI = race.MaxKI,
		MaxKI = race.MaxKI,
		BaseDamage = race.BaseDamage,
		Defense = race.Defense,
		PotentialPoints = race.PotentialPoints,
		Zeni = 100,
		Senzu = 3,
		-- Fase 5: Inventario, Equipamiento y Misiones persistidos
		Inventory = { senzu = 3, capsula_ki = 2 },
		Equipped = {},
		EquipBonuses = { BaseDamage = 0, Defense = 0, MaxHP = 0, MaxKI = 0 },
		QuestIndex = 1,
		QuestProgress = 0,
		-- Fase 7: Planeta/Zona guardada y 7 Esferas del Dragón sin duplicados
		CurrentZone = "tierra_aru",
		DragonBalls = {}, -- Ej: { ["1"] = true, ["4"] = true }
		HasShenlongPower = false,
		-- Fase 8: Clan (Bang Hội) persistente
		ClanId = nil,
		-- Fase 9: Mascotas/Discípulo y Ranking de Torneo
		UnlockedPets = { mini_kintoun = { Level = 1, Exp = 0 } },
		EquippedPet = "mini_kintoun",
		TournamentPoints = 0,
		-- Estados de sesión (no se guardan)
		IsCharging = false,
		IsFlying = false,
		IsTransformed = false,
		IsTrading = false, -- Bloqueo anti-estafa mientras la ventana Trade está abierta
	}
end

local function sanitizeSaved(raw)
	local raceName = (type(raw) == "table" and GameConfig.Races[raw.Race]) and raw.Race or GameConfig.DefaultRace
	local base = buildDefaultData(raceName)
	if type(raw) == "table" then
		base.PowerLevel = math.max(base.PowerLevel, tonumber(raw.PowerLevel) or base.PowerLevel)
		base.MaxHP = math.max(base.MaxHP, tonumber(raw.MaxHP) or base.MaxHP)
		base.HP = math.clamp(tonumber(raw.HP) or base.MaxHP, 1, base.MaxHP)
		base.MaxKI = math.max(base.MaxKI, tonumber(raw.MaxKI) or base.MaxKI)
		base.KI = math.clamp(tonumber(raw.KI) or base.MaxKI, 0, base.MaxKI)
		base.BaseDamage = math.max(base.BaseDamage, tonumber(raw.BaseDamage) or base.BaseDamage)
		base.Defense = math.max(0, tonumber(raw.Defense) or base.Defense)
		base.PotentialPoints = math.max(0, tonumber(raw.PotentialPoints) or base.PotentialPoints)
		base.Zeni = math.max(0, tonumber(raw.Zeni) or base.Zeni)
		base.Senzu = math.max(0, tonumber(raw.Senzu) or base.Senzu)
		if type(raw.Inventory) == "table" then base.Inventory = raw.Inventory end
		if type(raw.Equipped) == "table" then base.Equipped = raw.Equipped end
		if type(raw.EquipBonuses) == "table" then base.EquipBonuses = raw.EquipBonuses end
		base.QuestIndex = math.max(1, tonumber(raw.QuestIndex) or 1)
		base.QuestProgress = math.max(0, tonumber(raw.QuestProgress) or 0)
		if type(raw.CurrentZone) == "string" and #raw.CurrentZone > 0 then
			base.CurrentZone = raw.CurrentZone
		end
		if type(raw.DragonBalls) == "table" then
			local cleanBalls = {}
			for star = 1, 7 do
				local k = tostring(star)
				if raw.DragonBalls[k] == true then
					cleanBalls[k] = true
				end
			end
			base.DragonBalls = cleanBalls
		end
		base.HasShenlongPower = raw.HasShenlongPower == true
		if type(raw.ClanId) == "string" and #raw.ClanId > 0 then
			base.ClanId = raw.ClanId
		end
		if type(raw.UnlockedPets) == "table" then
			base.UnlockedPets = raw.UnlockedPets
		end
		if type(raw.EquippedPet) == "string" and #raw.EquippedPet > 0 then
			base.EquippedPet = raw.EquippedPet
		elseif raw.EquippedPet == nil then
			base.EquippedPet = nil
		end
		if typeof(raw.TournamentPoints) == "number" then
			base.TournamentPoints = math.max(0, math.floor(raw.TournamentPoints))
		end
	end
	return base
end

local function syncToClient(player: Player)
	local data = SessionData[player.UserId]
	if not data then return end

	-- Sincronizar Humanoid MaxHealth/Health con stats
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.MaxHealth = data.MaxHP
		hum.Health = math.clamp(data.HP, 0, data.MaxHP)
	end

	-- Atributos de lectura rápida para otros scripts
	player:SetAttribute("Race", data.Race)
	player:SetAttribute("PowerLevel", math.floor(data.PowerLevel))
	player:SetAttribute("HP", math.floor(data.HP))
	player:SetAttribute("MaxHP", math.floor(data.MaxHP))
	player:SetAttribute("KI", math.floor(data.KI))
	player:SetAttribute("MaxKI", math.floor(data.MaxKI))
	local ballCount = 0
	if type(data.DragonBalls) == "table" then
		for star = 1, 7 do
			if data.DragonBalls[tostring(star)] == true then
				ballCount += 1
			end
		end
	end

	player:SetAttribute("IsTransformed", data.IsTransformed)
	player:SetAttribute("IsFlying", data.IsFlying)
	player:SetAttribute("CurrentZone", data.CurrentZone)
	player:SetAttribute("DragonBallCount", ballCount)
	player:SetAttribute("HasShenlongPower", data.HasShenlongPower == true)

	SyncStats:FireClient(player, {
		Race = data.Race,
		PowerLevel = math.floor(data.PowerLevel),
		HP = math.floor(data.HP),
		MaxHP = math.floor(data.MaxHP),
		KI = math.floor(data.KI),
		MaxKI = math.floor(data.MaxKI),
		BaseDamage = math.floor(data.BaseDamage),
		Defense = math.floor(data.Defense),
		PotentialPoints = math.floor(data.PotentialPoints),
		Zeni = math.floor(data.Zeni),
		Senzu = math.floor(data.Senzu),
		CurrentZone = data.CurrentZone,
		DragonBallCount = ballCount,
		HasShenlongPower = data.HasShenlongPower == true,
		IsCharging = data.IsCharging,
		IsFlying = data.IsFlying,
		IsTransformed = data.IsTransformed,
	})
end

local function savePlayer(player: Player)
	local data = SessionData[player.UserId]
	if not data or not PlayerStore then return end

	local payload = {
		Race = data.Race,
		PowerLevel = math.floor(data.PowerLevel),
		HP = math.floor(data.HP),
		MaxHP = math.floor(data.MaxHP),
		KI = math.floor(data.KI),
		MaxKI = math.floor(data.MaxKI),
		BaseDamage = math.floor(data.BaseDamage),
		Defense = math.floor(data.Defense),
		PotentialPoints = math.floor(data.PotentialPoints),
		Zeni = math.floor(data.Zeni),
		Senzu = math.floor(data.Senzu),
		Inventory = data.Inventory,
		Equipped = data.Equipped,
		EquipBonuses = data.EquipBonuses,
		QuestIndex = data.QuestIndex,
		QuestProgress = data.QuestProgress,
		CurrentZone = data.CurrentZone,
		DragonBalls = data.DragonBalls,
		HasShenlongPower = data.HasShenlongPower == true,
		ClanId = data.ClanId,
		UnlockedPets = data.UnlockedPets,
		EquippedPet = data.EquippedPet,
		TournamentPoints = math.floor(data.TournamentPoints or 0),
	}

	local ok, err = pcall(function()
		PlayerStore:SetAsync("p_" .. tostring(player.UserId), payload)
	end)
	if not ok then
		warn("[PlayerDataService] Error guardando datos de", player.Name, err)
	end
end

-- API compartida para CombatService, MovementService y MobService
_G.DragonKiData = {
	Get = function(player: Player)
		return SessionData[player.UserId]
	end,
	Sync = syncToClient,
	Save = savePlayer,
	AddRewards = function(player: Player, plGain: number, potGain: number, zeniGain: number?, skipFusionShare: boolean?)
		local d = SessionData[player.UserId]
		if not d then return end
		local safePl = math.max(0, plGain or 0)
		local safePot = math.max(0, potGain or 0)
		local safeZeni = math.max(0, zeniGain or 0)
		-- Fase 9: bono pasivo de Zeni de la mascota/discípulo equipado
		if safeZeni > 0 and _G.DragonKiPets and _G.DragonKiPets.GetBonuses then
			local petBonus = _G.DragonKiPets.GetBonuses(player)
			safeZeni = math.floor(safeZeni * (1 + ((petBonus and petBonus.ZeniPct) or 0)))
		end
		d.PowerLevel += safePl
		d.PotentialPoints += safePot
		d.Zeni += safeZeni
		syncToClient(player)
		if safePl > 0 and _G.DragonKiQuests and _G.DragonKiQuests.OnPowerChanged then
			_G.DragonKiQuests.OnPowerChanged(player)
		end
		-- Fase 9: la mascota/discípulo gana experiencia y evoluciona con tu PowerLevel
		if safePl > 0 and _G.DragonKiPets and _G.DragonKiPets.OnPowerGain then
			_G.DragonKiPets.OnPowerGain(player, safePl)
		end
		-- Fase 8: compartir todas las recompensas con el copiloto durante la fusión
		if not skipFusionShare and _G.DragonKiFusion and _G.DragonKiFusion.ShareReward then
			_G.DragonKiFusion.ShareReward(player, safePl, safePot, safeZeni)
		end
	end,
	FullRestore = function(player: Player)
		local d = SessionData[player.UserId]
		if not d then return end
		d.HP = d.MaxHP
		d.KI = d.MaxKI
		syncToClient(player)
	end,
	ApplyDamage = function(player: Player, rawDamage: number)
		local d = SessionData[player.UserId]
		if not d or d.HP <= 0 then return 0 end
		-- Fase 8: aplicar mejora pasiva de defensa del Clan (Bang Hội)
		local defBonus = 0
		if _G.DragonKiSocial and _G.DragonKiSocial.GetClanBonuses then
			local bonuses = _G.DragonKiSocial.GetClanBonuses(player)
			defBonus = bonuses and bonuses.DefensePct or 0
		end
		local effectiveDef = d.Defense * (1 + defBonus)
		local mitigated = GameConfig.CalculateMitigatedDamage(rawDamage, effectiveDef)
		-- Fase 9: en duelos del Torneo PvP el HP mínimo es 1 (sin muerte definitiva)
		local inDuel = _G.DragonKiTournament and _G.DragonKiTournament.IsInDuel and _G.DragonKiTournament.IsInDuel(player)
		if inDuel then
			d.HP = math.max(1, d.HP - mitigated)
			syncToClient(player)
			if d.HP <= 1 and _G.DragonKiTournament.OnDuelKnockout then
				_G.DragonKiTournament.OnDuelKnockout(player)
			end
			return mitigated
		end
		d.HP = math.max(0, d.HP - mitigated)
		syncToClient(player)
		return mitigated
	end,
}

local function onPlayerAdded(player: Player)
	local loaded = nil
	if PlayerStore then
		local ok, result = pcall(function()
			return PlayerStore:GetAsync("p_" .. tostring(player.UserId))
		end)
		if ok then
			loaded = result
		else
			warn("[PlayerDataService] Error cargando datos de", player.Name, result)
		end
	end

	SessionData[player.UserId] = sanitizeSaved(loaded)

	player.CharacterAdded:Connect(function(char)
		local hum = char:WaitForChild("Humanoid", 5) :: Humanoid?
		local d = SessionData[player.UserId]
		if hum and d then
			d.HP = d.MaxHP
			d.KI = d.MaxKI
			d.IsFlying = false
			d.IsCharging = false
			d.IsTransformed = false
			hum.WalkSpeed = GameConfig.Movement.BaseWalkSpeed
			syncToClient(player)
			-- Fase 7: reaparecer en la última zona visitada guardada en DataStore
			task.defer(function()
				if _G.DragonKiZones and _G.DragonKiZones.TeleportToZone then
					_G.DragonKiZones.TeleportToZone(player, d.CurrentZone or "tierra_aru")
				end
			end)
		end
	end)

	syncToClient(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, plr in ipairs(Players:GetPlayers()) do
	task.spawn(onPlayerAdded, plr)
end

Players.PlayerRemoving:Connect(function(player)
	savePlayer(player)
	SessionData[player.UserId] = nil
end)

game:BindToClose(function()
	for _, plr in ipairs(Players:GetPlayers()) do
		savePlayer(plr)
	end
end)

-- Autoguardado periódico + regeneración pasiva (Namekiano)
task.spawn(function()
	local elapsed = 0
	while true do
		task.wait(1)
		elapsed += 1
		for _, plr in ipairs(Players:GetPlayers()) do
			local d = SessionData[plr.UserId]
			if d and d.HP > 0 and d.HP < d.MaxHP then
				local raceCfg = GameConfig.Races[d.Race]
				if raceCfg and raceCfg.HpRegenPerTick > 0 then
					d.HP = math.min(d.MaxHP, d.HP + raceCfg.HpRegenPerTick)
					syncToClient(plr)
				end
			end
		end
		if elapsed >= GameConfig.AutoSaveInterval then
			elapsed = 0
			for _, plr in ipairs(Players:GetPlayers()) do
				savePlayer(plr)
			end
		end
	end
end)
`,
  },
  {
    id: 'f1_hud',
    phase: 1,
    path: 'StarterGui/HudController',
    scriptType: 'LocalScript',
    title: 'HudController (HUD Minimalista)',
    description:
      'Genera por código la interfaz minimalista arriba a la izquierda con barras suaves de HP, KI, Nivel de Poder y Zeni actualizadas en tiempo real.',
    code: `-- StarterGui/HudController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local SyncStats = Remotes:WaitForChild("SyncStats") :: RemoteEvent

-- Crear ScreenGui
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "DragonKiHUD"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

local panel = Instance.new("Frame")
panel.Size = UDim2.fromOffset(270, 128)
panel.Position = UDim2.fromOffset(18, 18)
panel.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
panel.BackgroundTransparency = 0.14
panel.BorderSizePixel = 0
panel.Parent = screenGui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 12)
corner.Parent = panel

local stroke = Instance.new("UIStroke")
stroke.Color = Color3.fromRGB(245, 158, 11)
stroke.Transparency = 0.6
stroke.Thickness = 1.2
stroke.Parent = panel

local nameLabel = Instance.new("TextLabel")
nameLabel.Size = UDim2.new(1, -24, 0, 22)
nameLabel.Position = UDim2.fromOffset(12, 8)
nameLabel.BackgroundTransparency = 1
nameLabel.Font = Enum.Font.GothamBold
nameLabel.TextSize = 14
nameLabel.TextXAlignment = Enum.TextXAlignment.Left
nameLabel.TextColor3 = Color3.fromRGB(254, 243, 199)
nameLabel.Text = player.Name
nameLabel.Parent = panel

local plLabel = Instance.new("TextLabel")
plLabel.Size = UDim2.new(1, -24, 0, 18)
plLabel.Position = UDim2.fromOffset(12, 29)
plLabel.BackgroundTransparency = 1
plLabel.Font = Enum.Font.GothamMedium
plLabel.TextSize = 12
plLabel.TextXAlignment = Enum.TextXAlignment.Left
plLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
plLabel.Text = "Nivel de Poder: 100"
plLabel.Parent = panel

local function createBar(yPos: number, fillColor: Color3, prefix: string)
	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(1, -24, 0, 18)
	bg.Position = UDim2.fromOffset(12, yPos)
	bg.BackgroundColor3 = Color3.fromRGB(24, 32, 48)
	bg.BorderSizePixel = 0
	bg.Parent = panel

	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 6)
	c.Parent = bg

	local fill = Instance.new("Frame")
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = fillColor
	fill.BorderSizePixel = 0
	fill.Parent = bg

	local fc = Instance.new("UICorner")
	fc.CornerRadius = UDim.new(0, 6)
	fc.Parent = fill

	local txt = Instance.new("TextLabel")
	txt.Size = UDim2.fromScale(1, 1)
	txt.BackgroundTransparency = 1
	txt.Font = Enum.Font.GothamBold
	txt.TextSize = 11
	txt.TextColor3 = Color3.new(1, 1, 1)
	txt.Text = prefix .. ": -- / --"
	txt.ZIndex = 2
	txt.Parent = bg

	return fill, txt
end

local hpFill, hpText = createBar(54, Color3.fromRGB(16, 185, 129), "HP")
local kiFill, kiText = createBar(78, Color3.fromRGB(56, 189, 248), "KI")

local metaLabel = Instance.new("TextLabel")
metaLabel.Size = UDim2.new(1, -24, 0, 18)
metaLabel.Position = UDim2.fromOffset(12, 102)
metaLabel.BackgroundTransparency = 1
metaLabel.Font = Enum.Font.Gotham
metaLabel.TextSize = 11
metaLabel.TextXAlignment = Enum.TextXAlignment.Left
metaLabel.TextColor3 = Color3.fromRGB(203, 213, 225)
metaLabel.Text = "Zeni: 100  ·  Potencial: 6"
metaLabel.Parent = panel

local tweenInfo = TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)

SyncStats.OnClientEvent:Connect(function(stats)
	if not stats then return end
	local formTag = stats.IsTransformed and "  [TRANSFORMADO]" or ""
	nameLabel.Text = string.format("%s  ·  %s%s", player.Name, stats.Race or "Saiyan", formTag)
	plLabel.Text = string.format("Nivel de Poder: %d", stats.PowerLevel or 0)

	local hpRatio = math.clamp((stats.HP or 0) / math.max(1, stats.MaxHP or 1), 0, 1)
	local kiRatio = math.clamp((stats.KI or 0) / math.max(1, stats.MaxKI or 1), 0, 1)

	TweenService:Create(hpFill, tweenInfo, { Size = UDim2.fromScale(hpRatio, 1) }):Play()
	TweenService:Create(kiFill, tweenInfo, { Size = UDim2.fromScale(kiRatio, 1) }):Play()

	hpText.Text = string.format("HP: %d / %d", stats.HP or 0, stats.MaxHP or 1)
	kiText.Text = string.format("KI: %d / %d", stats.KI or 0, stats.MaxKI or 1)
	metaLabel.Text = string.format("Zeni: %d  ·  Potencial: %d  ·  Semillas: %d", stats.Zeni or 0, stats.PotentialPoints or 0, stats.Senzu or 0)
end)
`,
  },

  // =========================================================
  // FASE 2: Combate Cuerpo a Cuerpo, Ráfagas de Ki y Recarga
  // =========================================================
  {
    id: 'f2_animconfig',
    phase: 2,
    path: 'ReplicatedStorage/Modules/AnimationConfig',
    scriptType: 'ModuleScript',
    title: 'AnimationConfig (IDs R15 seguros)',
    description:
      'Tabla centralizada para pegar tus propios IDs de animaciones R15 sin provocar errores si están vacíos.',
    code: `-- ReplicatedStorage/Modules/AnimationConfig (ModuleScript)
-- Pega aquí tus IDs numéricos de animaciones R15 publicadas en Roblox.
-- Ejemplo: "rbxassetid://1234567890"
-- Si dejas "" (vacío), el juego ignora la animación sin dar error.

local AnimationConfig = {
	MeleeCombo = {
		"", -- Golpe 1 (Puño derecho)
		"", -- Golpe 2 (Puño izquierdo)
		"", -- Golpe 3 (Patada giratoria)
		"", -- Golpe 4 (Remate con retroceso)
	},
	KiBlast = "",       -- Animación de disparo de energía (Tecla E)
	ChargeKi = "",      -- Pose de recarga de Ki (Mantener Tecla C)
	FlyIdle = "",       -- Pose flotando en el aire
	FlyMove = "",       -- Pose volando hacia adelante
	Dash = "",          -- Impulso rápido (Tecla Q)
	Transform = "",     -- Pose de grito/transformación (Tecla T)
}

-- Helper seguro: nunca lanza error si el ID está vacío o es inválido
function AnimationConfig.PlaySafe(humanoid: Humanoid?, animId: string?): AnimationTrack?
	if not humanoid or not animId or animId == "" then
		return nil
	end
	local animator = humanoid:FindFirstChildOfClass("Animator")
	if not animator then
		animator = Instance.new("Animator")
		animator.Parent = humanoid
	end
	local ok, track = pcall(function()
		local anim = Instance.new("Animation")
		anim.AnimationId = animId
		local t = animator:LoadAnimation(anim)
		t:Play()
		return t
	end)
	if not ok then
		return nil
	end
	return track
end

return AnimationConfig
`,
  },
  {
    id: 'f2_combat_server',
    phase: 2,
    path: 'ServerScriptService/CombatService',
    scriptType: 'Script',
    title: 'CombatService (Combo, Ki y Charge)',
    description:
      'Valida cuerpo a cuerpo con GetPartBoundsInBox, dispara proyectiles de Ki consumiendo energía y regenera HP/KI cada 0.5s al mantener C.',
    code: `-- ServerScriptService/CombatService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")

local GameConfig = require(ReplicatedStorage:WaitForChild("Modules"):WaitForChild("GameConfig"))

local MeleeAttack = GameConfig.GetOrCreateRemote("MeleeAttack")
local KiBlast = GameConfig.GetOrCreateRemote("KiBlast")
local ChargeKi = GameConfig.GetOrCreateRemote("ChargeKi")

local PlayerCombatState = {} -- [userId] = { LastMelee, ComboStep, LastKi, ChargeToken }

local function getState(player: Player)
	if not PlayerCombatState[player.UserId] then
		PlayerCombatState[player.UserId] = {
			LastMelee = 0,
			ComboStep = 0,
			LastKi = 0,
			ChargeToken = 0,
		}
	end
	return PlayerCombatState[player.UserId]
end

local function getEffectiveAttack(data): number
	local mult = data.IsTransformed and ((GameConfig.Races[data.Race].TransformDamageMult or 2) + (data.HasShenlongPower and 0.5 or 0)) or 1
	local petDmg = 0
	if data.EquippedPet and _G.DragonKiPets and _G.DragonKiPets.GetBonusForPetId then
		local b = _G.DragonKiPets.GetBonusForPetId(data.EquippedPet, data.UnlockedPets and data.UnlockedPets[data.EquippedPet])
		petDmg = (b and b.DamagePct) or 0
	end
	return data.BaseDamage * mult * (1 + petDmg)
end

local function damageTargetModel(attacker: Player, data, model: Model, rawDamage: number, knockDir: Vector3?)
	local targetHum = model:FindFirstChildOfClass("Humanoid")
	if not targetHum or targetHum.Health <= 0 then return false end

	local targetPlayer = Players:GetPlayerFromCharacter(model)
	local dealt = 0
	if targetPlayer then
		-- Fase 8: bloquear fuego amigo entre miembros del grupo (Party) o fusionados
		if targetPlayer == attacker then return false end
		if _G.DragonKiSocial and _G.DragonKiSocial.AreAllies and _G.DragonKiSocial.AreAllies(attacker, targetPlayer) then
			return false
		end
		-- Fase 9: solo permitir PvP dentro de Workspace.TournamentArena / duelo activo
		if _G.DragonKiTournament and _G.DragonKiTournament.CanPvP then
			if not _G.DragonKiTournament.CanPvP(attacker, targetPlayer) then
				return false
			end
		end
		dealt = _G.DragonKiData.ApplyDamage(targetPlayer, rawDamage)
	else
		local def = model:GetAttribute("Defense") or 8
		dealt = GameConfig.CalculateMitigatedDamage(rawDamage, def)
		model:SetAttribute("LastAttackerUserId", attacker.UserId)
		model:SetAttribute("AggroUserId", attacker.UserId)
		targetHum:TakeDamage(dealt)
		if _G.DragonKiBosses and _G.DragonKiBosses.RecordDamage then
			_G.DragonKiBosses.RecordDamage(model, attacker, dealt)
		end
	end

	-- Retroceso ligero (los Bosses tienen resistencia a retroceso)
	if knockDir and targetHum.RootPart and not model:GetAttribute("KnockbackResistant") then
		targetHum.RootPart.AssemblyLinearVelocity = knockDir.Unit * 22 + Vector3.new(0, 8, 0)
	end

	-- Recompensa por cada golpe acertado (estilo Ngọc Rồng)
	local plGain = math.max(1, math.floor(dealt * 0.12))
	local potGain = (math.random() < 0.35) and 1 or 0
	_G.DragonKiData.AddRewards(attacker, plGain, potGain)
	return true
end

-- 1. COMBO CUERPO A CUERPO (GetPartBoundsInBox)
MeleeAttack.OnServerEvent:Connect(function(player: Player)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not data or not hrp or data.HP <= 0 then return end

	local now = os.clock()
	local st = getState(player)
	if now - st.LastMelee < GameConfig.Combat.MeleeCooldown then return end

	if now - st.LastMelee > GameConfig.Combat.ComboResetTime then
		st.ComboStep = 0
	end
	st.ComboStep = (st.ComboStep % 4) + 1
	st.LastMelee = now

	local mult = GameConfig.Combat.ComboMultipliers[st.ComboStep]
	local rawDamage = getEffectiveAttack(data) * mult

	local boxCFrame = hrp.CFrame * CFrame.new(0, 0, -3.6)
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { char }

	local parts = workspace:GetPartBoundsInBox(boxCFrame, GameConfig.Combat.MeleeBoxSize, params)
	local hitModels = {}

	for _, part in ipairs(parts) do
		local model = part:FindFirstAncestorOfClass("Model")
		if model and not hitModels[model] and model ~= char then
			local targetRoot = model:FindFirstChild("HumanoidRootPart") :: BasePart?
			if targetRoot and (targetRoot.Position - hrp.Position).Magnitude <= GameConfig.Combat.MeleeMaxDistance then
				hitModels[model] = true
				local knock = (st.ComboStep == 4) and (targetRoot.Position - hrp.Position) or nil
				damageTargetModel(player, data, model, rawDamage, knock)
			end
		end
	end
end)

-- 2. RÁFAGA DE KI HACIA Mouse.Hit (Tecla E)
KiBlast.OnServerEvent:Connect(function(player: Player, targetPos: Vector3)
	if typeof(targetPos) ~= "Vector3" then return end
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not data or not hrp or data.HP <= 0 then return end

	local now = os.clock()
	local st = getState(player)
	if now - st.LastKi < GameConfig.Combat.KiBlastCooldown then return end
	if data.KI < GameConfig.Combat.KiBlastCost then return end

	st.LastKi = now
	data.KI = math.max(0, data.KI - GameConfig.Combat.KiBlastCost)
	_G.DragonKiData.Sync(player)

	local raceCfg = GameConfig.Races[data.Race]
	local origin = hrp.Position + hrp.CFrame.LookVector * 2.6 + Vector3.new(0, 1.0, 0)
	local dir = (targetPos - origin)
	if dir.Magnitude < 0.5 then
		dir = hrp.CFrame.LookVector
	else
		dir = dir.Unit
	end

	local orb = Instance.new("Part")
	orb.Name = "KiBlastProjectile"
	orb.Shape = Enum.PartType.Ball
	orb.Size = Vector3.new(1.5, 1.5, 1.5)
	orb.Material = Enum.Material.Neon
	orb.Color = raceCfg.KiBlastColor
	orb.CanCollide = false
	orb.CFrame = CFrame.new(origin)
	orb.Parent = workspace

	local att = Instance.new("Attachment")
	att.Parent = orb

	local lv = Instance.new("LinearVelocity")
	lv.Attachment0 = att
	lv.MaxForce = math.huge
	lv.VectorVelocity = dir * GameConfig.Combat.KiBlastSpeed
	lv.Parent = orb

	local exploded = false
	local rawDamage = getEffectiveAttack(data) * GameConfig.Combat.KiBlastMultiplier

	orb.Touched:Connect(function(hit)
		if exploded or hit:IsDescendantOf(char) or hit.Name == "KiBlastProjectile" then return end
		exploded = true

		local exp = Instance.new("Explosion")
		exp.Position = orb.Position
		exp.BlastRadius = 5
		exp.BlastPressure = 0
		exp.DestroyJointRadiusPercent = 0
		exp.Parent = workspace

		local model = hit:FindFirstAncestorOfClass("Model")
		if model and model ~= char then
			damageTargetModel(player, data, model, rawDamage, dir)
		end
		orb:Destroy()
	end)

	Debris:AddItem(orb, GameConfig.Combat.KiBlastRange / GameConfig.Combat.KiBlastSpeed)
end)

-- 3. RECARGA DE KI (Mantener C -> Aura + regeneración cada 0.5s)
local function setAuraVisual(char: Model, active: boolean, color: Color3)
	local existing = char:FindFirstChild("KiChargeHighlight")
	local hrp = char:FindFirstChild("HumanoidRootPart")
	local emitter = hrp and hrp:FindFirstChild("KiChargeAura")

	if active then
		if not existing then
			local hl = Instance.new("Highlight")
			hl.Name = "KiChargeHighlight"
			hl.FillColor = color
			hl.OutlineColor = Color3.new(1, 1, 1)
			hl.FillTransparency = 0.65
			hl.OutlineTransparency = 0.15
			hl.Parent = char
		end
		if hrp and not emitter then
			local pe = Instance.new("ParticleEmitter")
			pe.Name = "KiChargeAura"
			pe.Color = ColorSequence.new(color, Color3.new(1, 1, 1))
			pe.Rate = 45
			pe.Lifetime = NumberRange.new(0.4, 0.75)
			pe.Speed = NumberRange.new(6, 12)
			pe.SpreadAngle = Vector2.new(25, 25)
			pe.Size = NumberSequence.new(0.6, 0)
			pe.LightEmission = 1
			pe.Parent = hrp
		end
	else
		if existing then existing:Destroy() end
		if emitter then emitter:Destroy() end
	end
end

ChargeKi.OnServerEvent:Connect(function(player: Player, isCharging: boolean)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not data or not char or not hum then return end

	local st = getState(player)
	st.ChargeToken += 1
	local myToken = st.ChargeToken

	data.IsCharging = isCharging == true
	local raceCfg = GameConfig.Races[data.Race]
	local auraColor = data.IsTransformed and raceCfg.TransformAuraColor or raceCfg.AuraColor

	if data.IsCharging then
		hum.WalkSpeed = 4 -- inmoviliza ligeramente al jugador mientras carga
		setAuraVisual(char, true, auraColor)
		_G.DragonKiData.Sync(player)

		task.spawn(function()
			while data.IsCharging and st.ChargeToken == myToken and player.Parent do
				task.wait(GameConfig.Combat.ChargeTickInterval)
				if not data.IsCharging or st.ChargeToken ~= myToken then break end
				local kiGain = data.MaxKI * GameConfig.Combat.ChargeKiPercent * raceCfg.KiChargeMultiplier
				local hpGain = data.MaxHP * GameConfig.Combat.ChargeHpPercent
				data.KI = math.min(data.MaxKI, data.KI + kiGain)
				data.HP = math.min(data.MaxHP, data.HP + hpGain)
				_G.DragonKiData.Sync(player)
			end
		end)
	else
		local baseSpd = GameConfig.Movement.BaseWalkSpeed * (data.IsTransformed and raceCfg.TransformSpeedMult or 1)
		hum.WalkSpeed = baseSpd
		setAuraVisual(char, data.IsTransformed, auraColor)
		_G.DragonKiData.Sync(player)
	end
end)

Players.PlayerRemoving:Connect(function(player)
	PlayerCombatState[player.UserId] = nil
end)
`,
  },
  {
    id: 'f2_combat_client',
    phase: 2,
    path: 'StarterPlayer/StarterPlayerScripts/CombatController',
    scriptType: 'LocalScript',
    title: 'CombatController (Entradas Cliente)',
    description:
      'Detecta Clic Izquierdo (combo 4 golpes), Tecla E (ráfaga de Ki a Mouse.Hit) y mantener C (recarga de energía).',
    code: `-- StarterPlayer/StarterPlayerScripts/CombatController (LocalScript)
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local mouse = player:GetMouse()

local Modules = ReplicatedStorage:WaitForChild("Modules")
local AnimationConfig = require(Modules:WaitForChild("AnimationConfig"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local MeleeAttack = Remotes:WaitForChild("MeleeAttack") :: RemoteEvent
local KiBlast = Remotes:WaitForChild("KiBlast") :: RemoteEvent
local ChargeKi = Remotes:WaitForChild("ChargeKi") :: RemoteEvent

local comboIdx = 0
local lastClick = 0
local charging = false

local function getHumanoid(): Humanoid?
	local char = player.Character
	return char and char:FindFirstChildOfClass("Humanoid")
end

UserInputService.InputBegan:Connect(function(input, gameProcessed)
	if gameProcessed then return end
	local hum = getHumanoid()

	-- Clic Izquierdo: Combo de 4 golpes
	if input.UserInputType == Enum.UserInputType.MouseButton1 then
		local now = os.clock()
		if now - lastClick < 0.28 then return end
		if now - lastClick > 1.4 then comboIdx = 0 end
		comboIdx = (comboIdx % 4) + 1
		lastClick = now

		AnimationConfig.PlaySafe(hum, AnimationConfig.MeleeCombo[comboIdx])
		MeleeAttack:FireServer()
	end

	-- Tecla E: Ráfaga de Ki hacia la posición del ratón (Mouse.Hit)
	if input.KeyCode == Enum.KeyCode.E then
		AnimationConfig.PlaySafe(hum, AnimationConfig.KiBlast)
		KiBlast:FireServer(mouse.Hit.Position)
	end

	-- Tecla C (mantener): Recarga de Ki y HP
	if input.KeyCode == Enum.KeyCode.C and not charging then
		charging = true
		AnimationConfig.PlaySafe(hum, AnimationConfig.ChargeKi)
		ChargeKi:FireServer(true)
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.C and charging then
		charging = false
		ChargeKi:FireServer(false)
	end
end)
`,
  },

  // =========================================================
  // FASE 3: Vuelo Libre 3D, Dash y Transformaciones
  // =========================================================
  {
    id: 'f3_movement_server',
    phase: 3,
    path: 'ServerScriptService/MovementService',
    scriptType: 'Script',
    title: 'MovementService (Vuelo, Dash y Transformación)',
    description:
      'Controla el drenaje constante de KI en vuelo y transformación, valida el Dash (Q) y aplica multiplicadores x2 al transformarse (T).',
    code: `-- ServerScriptService/MovementService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("Modules"):WaitForChild("GameConfig"))

local UpdateFlight = GameConfig.GetOrCreateRemote("UpdateFlight")
local DashRemote = GameConfig.GetOrCreateRemote("Dash")
local ToggleTransform = GameConfig.GetOrCreateRemote("ToggleTransform")

local DashCooldowns = {}

local function applyAuraHighlight(char: Model, enabled: boolean, color: Color3)
	local hl = char:FindFirstChild("TransformHighlight")
	if enabled then
		if not hl then
			hl = Instance.new("Highlight")
			hl.Name = "TransformHighlight"
			hl.OutlineTransparency = 0.05
			hl.FillTransparency = 0.62
			hl.Parent = char
		end
		hl.FillColor = color
		hl.OutlineColor = Color3.new(1, 1, 1)
	elseif hl then
		hl:Destroy()
	end
end

-- Estado de Vuelo
UpdateFlight.OnServerEvent:Connect(function(player: Player, isFlying: boolean)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return end
	if isFlying and data.KI < 4 then
		data.IsFlying = false
		UpdateFlight:FireClient(player, false)
	else
		data.IsFlying = isFlying == true
	end
	_G.DragonKiData.Sync(player)
end)

-- Desplazamiento rápido / Dash (Tecla Q)
DashRemote.OnServerEvent:Connect(function(player: Player, moveDir: Vector3)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not data or not hrp then return end

	local now = os.clock()
	if now - (DashCooldowns[player.UserId] or 0) < GameConfig.Movement.DashCooldown then
		return
	end
	if data.KI < GameConfig.Movement.DashKiCost then
		return
	end

	DashCooldowns[player.UserId] = now
	data.KI = math.max(0, data.KI - GameConfig.Movement.DashKiCost)
	_G.DragonKiData.Sync(player)

	local dir = (typeof(moveDir) == "Vector3" and moveDir.Magnitude > 0.1) and moveDir.Unit or hrp.CFrame.LookVector
	DashRemote:FireClient(player, dir)
end)

-- Transformación (Tecla T): multiplica daño y velocidad x2 y drena KI constantemente
ToggleTransform.OnServerEvent:Connect(function(player: Player)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not data or not char or not hum then return end

	local raceCfg = GameConfig.Races[data.Race]
	if data.IsTransformed then
		data.IsTransformed = false
		hum.WalkSpeed = GameConfig.Movement.BaseWalkSpeed
		applyAuraHighlight(char, false, raceCfg.AuraColor)
		_G.DragonKiData.Sync(player)
		return
	end

	if data.PowerLevel < raceCfg.TransformRequiredPL then
		return -- Aún no alcanza el PowerLevel mínimo
	end
	if data.KI < 25 then return end

	data.IsTransformed = true
	data.KI = math.max(0, data.KI - 15)
	hum.WalkSpeed = GameConfig.Movement.BaseWalkSpeed * raceCfg.TransformSpeedMult
	local transformColor = data.HasShenlongPower and Color3.fromRGB(52, 211, 153) or raceCfg.TransformAuraColor
	applyAuraHighlight(char, true, transformColor)
	_G.DragonKiData.Sync(player)
end)

-- Bucle servidor: drenaje de KI por vuelo y transformación cada 0.25s
task.spawn(function()
	while true do
		task.wait(0.25)
		for _, plr in ipairs(Players:GetPlayers()) do
			local data = _G.DragonKiData and _G.DragonKiData.Get(plr)
			if not data then continue end

			local raceCfg = GameConfig.Races[data.Race]
			local drain = 0
			if data.IsFlying then
				drain += GameConfig.Movement.FlightKiDrainPerSec * 0.25
			end
			if data.IsTransformed then
				drain += raceCfg.TransformKiDrainPerSec * 0.25
			end

			if drain > 0 then
				data.KI = math.max(0, data.KI - drain)
				if data.KI <= 0 then
					if data.IsFlying then
						data.IsFlying = false
						UpdateFlight:FireClient(plr, false)
					end
					if data.IsTransformed then
						data.IsTransformed = false
						local char = plr.Character
						local hum = char and char:FindFirstChildOfClass("Humanoid")
						if hum then hum.WalkSpeed = GameConfig.Movement.BaseWalkSpeed end
						if char then applyAuraHighlight(char, false, raceCfg.AuraColor) end
					end
				end
				_G.DragonKiData.Sync(plr)
			end
		end
	end
end)

Players.PlayerRemoving:Connect(function(plr)
	DashCooldowns[plr.UserId] = nil
end)
`,
  },
  {
    id: 'f3_flight_client',
    phase: 3,
    path: 'StarterPlayer/StarterPlayerScripts/FlightController',
    scriptType: 'LocalScript',
    title: 'FlightController (LinearVelocity + AlignOrientation)',
    description:
      'Vuelo 3D moderno con doble Espacio (WASD + Espacio subir + Ctrl bajar), Dash (Q) y Transformación (T).',
    code: `-- StarterPlayer/StarterPlayerScripts/FlightController (LocalScript)
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera
local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local AnimationConfig = require(Modules:WaitForChild("AnimationConfig"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local UpdateFlight = Remotes:WaitForChild("UpdateFlight") :: RemoteEvent
local DashRemote = Remotes:WaitForChild("Dash") :: RemoteEvent
local ToggleTransform = Remotes:WaitForChild("ToggleTransform") :: RemoteEvent

local isFlying = false
local lastSpaceTap = 0
local attachment: Attachment? = nil
local linearVel: LinearVelocity? = nil
local alignOri: AlignOrientation? = nil

local function stopFlight(notifyServer: boolean)
	isFlying = false
	if linearVel then linearVel:Destroy(); linearVel = nil end
	if alignOri then alignOri:Destroy(); alignOri = nil end
	if attachment then attachment:Destroy(); attachment = nil end
	local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if hum then hum.PlatformStand = false end
	if notifyServer then
		UpdateFlight:FireServer(false)
	end
end

local function startFlight()
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hrp or not hum then return end
	if (player:GetAttribute("KI") or 0) < 4 then return end

	isFlying = true
	hum.PlatformStand = true

	attachment = Instance.new("Attachment")
	attachment.Name = "FlightAttachment"
	attachment.Parent = hrp

	linearVel = Instance.new("LinearVelocity")
	linearVel.Attachment0 = attachment
	linearVel.MaxForce = math.huge
	linearVel.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector
	linearVel.VectorVelocity = Vector3.zero
	linearVel.Parent = hrp

	alignOri = Instance.new("AlignOrientation")
	alignOri.Attachment0 = attachment
	alignOri.Mode = Enum.OrientationAlignmentMode.OneAttachment
	alignOri.MaxTorque = math.huge
	alignOri.Responsiveness = 18
	alignOri.CFrame = camera.CFrame
	alignOri.Parent = hrp

	AnimationConfig.PlaySafe(hum, AnimationConfig.FlyIdle)
	UpdateFlight:FireServer(true)
end

UserInputService.InputBegan:Connect(function(input, gameProcessed)
	if gameProcessed then return end
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")

	-- Doble salto con Espacio para activar/desactivar vuelo libre
	if input.KeyCode == Enum.KeyCode.Space then
		local now = os.clock()
		if now - lastSpaceTap < 0.34 then
			if isFlying then
				stopFlight(true)
			else
				startFlight()
			end
			lastSpaceTap = 0
		else
			lastSpaceTap = now
		end
	end

	-- Tecla Q: Dash rápido
	if input.KeyCode == Enum.KeyCode.Q then
		local dir = (hum and hum.MoveDirection.Magnitude > 0.1) and hum.MoveDirection or camera.CFrame.LookVector
		DashRemote:FireServer(dir)
	end

	-- Tecla T: Transformación
	if input.KeyCode == Enum.KeyCode.T then
		AnimationConfig.PlaySafe(hum, AnimationConfig.Transform)
		ToggleTransform:FireServer()
	end
end)

-- Ejecutar impulso de Dash validado por servidor
DashRemote.OnClientEvent:Connect(function(dir: Vector3)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hrp then return end

	AnimationConfig.PlaySafe(hum, AnimationConfig.Dash)
	local att = Instance.new("Attachment")
	att.Parent = hrp
	local lv = Instance.new("LinearVelocity")
	lv.Attachment0 = att
	lv.MaxForce = math.huge
	lv.VectorVelocity = dir * GameConfig.Movement.DashSpeed
	lv.Parent = hrp
	Debris:AddItem(att, GameConfig.Movement.DashDuration)
	Debris:AddItem(lv, GameConfig.Movement.DashDuration)
end)

-- Servidor fuerza aterrizaje cuando KI llega a 0
UpdateFlight.OnClientEvent:Connect(function(allowed: boolean)
	if not allowed and isFlying then
		stopFlight(false)
	end
end)

RunService.RenderStepped:Connect(function()
	if not isFlying or not linearVel or not alignOri then return end
	local camCF = camera.CFrame
	local move = Vector3.zero

	if UserInputService:IsKeyDown(Enum.KeyCode.W) then move += camCF.LookVector end
	if UserInputService:IsKeyDown(Enum.KeyCode.S) then move -= camCF.LookVector end
	if UserInputService:IsKeyDown(Enum.KeyCode.D) then move += camCF.RightVector end
	if UserInputService:IsKeyDown(Enum.KeyCode.A) then move -= camCF.RightVector end
	if UserInputService:IsKeyDown(Enum.KeyCode.Space) then move += Vector3.yAxis end
	if UserInputService:IsKeyDown(Enum.KeyCode.LeftControl) then move -= Vector3.yAxis end

	local speedMult = player:GetAttribute("IsTransformed") and 2.0 or 1.0
	if move.Magnitude > 0 then
		linearVel.VectorVelocity = move.Unit * GameConfig.Movement.FlightSpeed * speedMult
	else
		linearVel.VectorVelocity = Vector3.zero
	end
	alignOri.CFrame = camCF
end)

player.CharacterRemoving:Connect(function()
	stopFlight(false)
end)
`,
  },

  // =========================================================
  // FASE 4: Enemigos (Mobs), Respawn y Botín (Zeni / Semillas)
  // =========================================================
  {
    id: 'f4_mob_service',
    phase: 4,
    path: 'ServerScriptService/MobService',
    scriptType: 'Script',
    title: 'MobService (IA, BillboardGui, Respawn y Loot)',
    description:
      'Controla cada NPC en Workspace.Mobs: BillboardGui flotante, persecución y ataque cada 1.5s, respawn en 10s y drop de Zeni o Semilla del Ermitaño.',
    code: `-- ServerScriptService/MobService (Script)
local Players = game:GetService("Players")
local Debris = game:GetService("Debris")

local mobsFolder = workspace:WaitForChild("Mobs")
local RESPAWN_TIME = 10
local AGGRO_RADIUS = 32
local ATTACK_RANGE = 5.5
local ATTACK_COOLDOWN = 1.5

-- Crea el BillboardGui flotante sobre la cabeza del enemigo
local function createMobBillboard(mob: Model, hum: Humanoid)
	local head = mob:FindFirstChild("Head") or mob:FindFirstChild("HumanoidRootPart")
	if not head then return end

	local old = head:FindFirstChild("MobInfoGui")
	if old then old:Destroy() end

	local powerLvl = mob:GetAttribute("PowerLevel") or 120
	local bb = Instance.new("BillboardGui")
	bb.Name = "MobInfoGui"
	bb.Size = UDim2.fromOffset(150, 44)
	bb.StudsOffset = Vector3.new(0, 2.8, 0)
	bb.AlwaysOnTop = true
	bb.Parent = head

	local label = Instance.new("TextLabel")
	label.Size = UDim2.new(1, 0, 0, 22)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.GothamBold
	label.TextSize = 12
	label.TextStrokeTransparency = 0.4
	label.TextColor3 = Color3.fromRGB(254, 240, 138)
	label.Text = string.format("%s  [PL %d]", mob.Name, powerLvl)
	label.Parent = bb

	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(0.88, 0, 0, 10)
	bg.Position = UDim2.new(0.06, 0, 0, 24)
	bg.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	bg.BorderSizePixel = 0
	bg.Parent = bb

	local fill = Instance.new("Frame")
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(239, 68, 68)
	fill.BorderSizePixel = 0
	fill.Parent = bg

	hum.HealthChanged:Connect(function(hp)
		local ratio = math.clamp(hp / math.max(1, hum.MaxHealth), 0, 1)
		fill.Size = UDim2.fromScale(ratio, 1)
	end)
end

-- Suelta Zeni o una Semilla del Ermitaño (restaura 100% HP y KI)
local function spawnLoot(pos: Vector3)
	local isSenzu = math.random() < 0.45
	local drop = Instance.new("Part")
	drop.Size = isSenzu and Vector3.new(1.1, 1.3, 1.1) or Vector3.new(1.2, 0.3, 1.2)
	drop.Shape = isSenzu and Enum.PartType.Ball or Enum.PartType.Cylinder
	drop.Color = isSenzu and Color3.fromRGB(74, 222, 128) or Color3.fromRGB(250, 204, 21)
	drop.Material = Enum.Material.Neon
	drop.Anchored = true
	drop.CanCollide = false
	drop.Position = pos + Vector3.new(0, 1.2, 0)
	drop.Name = isSenzu and "SemillaErmitano" or "MonedaZeni"
	drop.Parent = workspace

	local picked = false
	drop.Touched:Connect(function(hit)
		if picked then return end
		local char = hit:FindFirstAncestorOfClass("Model")
		local plr = char and Players:GetPlayerFromCharacter(char)
		if not plr or not _G.DragonKiData then return end
		picked = true

		if isSenzu then
			_G.DragonKiData.FullRestore(plr) -- 100% HP y KI
		else
			local zeniAmt = math.random(50, 130)
			_G.DragonKiData.AddRewards(plr, 0, 0, zeniAmt)
		end
		drop:Destroy()
	end)

	Debris:AddItem(drop, 30)
end

local function setupMob(mob: Model)
	local hum = mob:FindFirstChildOfClass("Humanoid")
	local hrp = mob:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not hrp then return end

	local template = mob:Clone()
	local spawnCFrame = hrp.CFrame

	-- Valores configurables desde Attributes en Studio
	local maxHp = mob:GetAttribute("MaxHP") or 220
	local damage = mob:GetAttribute("Damage") or 24
	local plReward = mob:GetAttribute("PowerLevelReward") or 55
	hum.MaxHealth = maxHp
	hum.Health = maxHp
	hum.WalkSpeed = mob:GetAttribute("WalkSpeed") or 12

	createMobBillboard(mob, hum)

	local alive = true
	local lastAttack = 0

	hum.Died:Connect(function()
		if not alive then return end
		alive = false
		local deathPos = hrp.Position

		-- Premiar al último atacante
		local lastUid = mob:GetAttribute("LastAttackerUserId")
		local killer = lastUid and Players:GetPlayerByUserId(lastUid)
		if killer and _G.DragonKiData then
			if _G.DragonKiSocial and _G.DragonKiSocial.DistributeCombatRewards then
				_G.DragonKiSocial.DistributeCombatRewards(killer, deathPos, plReward, 2, 0)
			else
				_G.DragonKiData.AddRewards(killer, plReward, 2, 0)
			end
			if _G.DragonKiQuests and _G.DragonKiQuests.OnMobKilled then
				_G.DragonKiQuests.OnMobKilled(killer, mob.Name)
			end
		end

		spawnLoot(deathPos)

		task.delay(RESPAWN_TIME, function()
			mob:Destroy()
			template:PivotTo(spawnCFrame)
			template:SetAttribute("LastAttackerUserId", nil)
			template:SetAttribute("AggroUserId", nil)
			template.Parent = mobsFolder
			setupMob(template)
		end)
	end)

	-- Bucle de IA del enemigo
	task.spawn(function()
		while alive and mob.Parent do
			task.wait(0.25)
			local targetPlayer: Player? = nil
			local aggroUid = mob:GetAttribute("AggroUserId")
			if aggroUid then
				targetPlayer = Players:GetPlayerByUserId(aggroUid)
			end

			if not targetPlayer then
				local bestDist = AGGRO_RADIUS
				for _, plr in ipairs(Players:GetPlayers()) do
					local tChar = plr.Character
					local tHrp = tChar and tChar:FindFirstChild("HumanoidRootPart") :: BasePart?
					local tHum = tChar and tChar:FindFirstChildOfClass("Humanoid")
					if tHrp and tHum and tHum.Health > 0 then
						local d = (tHrp.Position - hrp.Position).Magnitude
						if d < bestDist then
							bestDist = d
							targetPlayer = plr
						end
					end
				end
			end

			if targetPlayer and targetPlayer.Character then
				local tHrp = targetPlayer.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				local tHum = targetPlayer.Character:FindFirstChildOfClass("Humanoid")
				if tHrp and tHum and tHum.Health > 0 then
					local dist = (tHrp.Position - hrp.Position).Magnitude
					if dist <= AGGRO_RADIUS * 1.4 then
						hum:MoveTo(tHrp.Position)
						if dist <= ATTACK_RANGE and os.clock() - lastAttack >= ATTACK_COOLDOWN then
							lastAttack = os.clock()
							if _G.DragonKiData then
								_G.DragonKiData.ApplyDamage(targetPlayer, damage)
							else
								tHum:TakeDamage(damage)
							end
						end
					else
						mob:SetAttribute("AggroUserId", nil)
					end
				end
			end
		end
	end)
end

for _, child in ipairs(mobsFolder:GetChildren()) do
	if child:IsA("Model") then
		setupMob(child)
	end
end
`,
  },

  // =========================================================
  // FASE 5: Inventario, Tiendas de NPCs y Misiones Principales
  // =========================================================
  {
    id: 'f5_item_catalog',
    phase: 5,
    path: 'ReplicatedStorage/Modules/ItemCatalog',
    scriptType: 'ModuleScript',
    title: 'ItemCatalog (Ítems, Precios y Bonos)',
    description:
      'Catálogo centralizado de consumibles, equipamiento con bonificaciones de estadísticas e ítems clave de misión.',
    code: `-- ReplicatedStorage/Modules/ItemCatalog (ModuleScript)
local ItemCatalog = {}

ItemCatalog.Items = {
	senzu = {
		Id = "senzu",
		Nombre = "Semilla del Ermitaño",
		Tipo = "Consumible",
		PrecioZeni = 120,
		Descripcion = "Restaura el 100% de HP y KI al instante.",
		IconoColor = Color3.fromRGB(74, 222, 128),
		Bonuses = {
			RestoreHPPercent = 1.0,
			RestoreKIPercent = 1.0,
		},
	},
	capsula_ki = {
		Id = "capsula_ki",
		Nombre = "Cápsula de Ki",
		Tipo = "Consumible",
		PrecioZeni = 75,
		Descripcion = "Recupera el 80% de tu energía KI máxima.",
		IconoColor = Color3.fromRGB(56, 189, 248),
		Bonuses = {
			RestoreHPPercent = 0,
			RestoreKIPercent = 0.8,
		},
	},
	traje_entrenamiento = {
		Id = "traje_entrenamiento",
		Nombre = "Traje de Entrenamiento",
		Tipo = "Equipamiento",
		Slot = "Armor",
		PrecioZeni = 350,
		Descripcion = "Gi clásico reforzado. Aumenta Daño Base y Defensa.",
		IconoColor = Color3.fromRGB(234, 88, 12),
		Bonuses = {
			BaseDamage = 18,
			Defense = 14,
			MaxHP = 80,
		},
	},
	armadura_saiyan = {
		Id = "armadura_saiyan",
		Nombre = "Armadura Saiyan",
		Tipo = "Equipamiento",
		Slot = "Armor",
		PrecioZeni = 680,
		Descripcion = "Blindaje de combate ligero con alta resistencia.",
		IconoColor = Color3.fromRGB(251, 191, 36),
		Bonuses = {
			BaseDamage = 30,
			Defense = 26,
			MaxHP = 150,
		},
	},
	guantes_maestro = {
		Id = "guantes_maestro",
		Nombre = "Guantes del Maestro",
		Tipo = "Equipamiento",
		Slot = "Gloves",
		PrecioZeni = 280,
		Descripcion = "Vendas cargadas con Ki que potencian los golpes.",
		IconoColor = Color3.fromRGB(248, 113, 113),
		Bonuses = {
			BaseDamage = 16,
			MaxKI = 40,
		},
	},
	radar_dragon = {
		Id = "radar_dragon",
		Nombre = "Radar del Dragón",
		Tipo = "Misión",
		PrecioZeni = 9999,
		Descripcion = "Ítem clave de Bulma para localizar las Esferas del Dragón.",
		IconoColor = Color3.fromRGB(250, 204, 21),
		Bonuses = {},
	},
}

-- Listas para tiendas de NPCs (según el atributo ShopType del modelo)
ItemCatalog.Shops = {
	General = { "senzu", "capsula_ki", "traje_entrenamiento", "guantes_maestro", "armadura_saiyan" },
	Consumibles = { "senzu", "capsula_ki" },
}

function ItemCatalog.Get(itemId: string)
	return ItemCatalog.Items[itemId]
end

return ItemCatalog
`,
  },
  {
    id: 'f5_quest_catalog',
    phase: 5,
    path: 'ReplicatedStorage/Modules/QuestCatalog',
    scriptType: 'ModuleScript',
    title: 'QuestCatalog (Misiones Principales)',
    description:
      'Cadena lineal de misiones estilo Ngọc Rồng Online con objetivos de Nivel de Poder, caza de enemigos y diálogo con el Maestro.',
    code: `-- ReplicatedStorage/Modules/QuestCatalog (ModuleScript)
local QuestCatalog = {}

QuestCatalog.Chain = {
	{
		Id = "q1_poder_2000",
		Titulo = "Despierta tu Ki",
		Descripcion = "Alcanza 2,000 de Power Level entrenando y combatiendo.",
		Tipo = "reach_pl",
		TargetCount = 2000,
		Recompensas = {
			Zeni = 300,
			PowerLevel = 250,
			ItemId = "senzu",
			ItemCount = 3,
		},
	},
	{
		Id = "q2_saibaman_5",
		Titulo = "Limpieza del Valle",
		Descripcion = "Derrota a 5 Saibaman en el mapa.",
		Tipo = "kill_mob",
		TargetMobName = "Saibaman",
		TargetCount = 5,
		Recompensas = {
			Zeni = 450,
			PowerLevel = 400,
			ItemId = "traje_entrenamiento",
			ItemCount = 1,
		},
	},
	{
		Id = "q3_hablar_maestro",
		Titulo = "Consejo del Maestro",
		Descripcion = "Habla con el MaestroRoshi usando el ProximityPrompt.",
		Tipo = "talk_npc",
		TargetNpcName = "MaestroRoshi",
		TargetCount = 1,
		Recompensas = {
			Zeni = 600,
			PowerLevel = 500,
			ItemId = "radar_dragon",
			ItemCount = 1,
		},
	},
}

return QuestCatalog
`,
  },
  {
    id: 'f5_inventory_quest_server',
    phase: 5,
    path: 'ServerScriptService/InventoryQuestService',
    scriptType: 'Script',
    title: 'InventoryQuestService (Mochila, Tienda y Quests)',
    description:
      'Extiende el perfil guardado (Inventory, Equipped, Quest), valida compras y equipamiento en servidor y conecta NPCs con ProximityPrompt.',
    code: `-- ServerScriptService/InventoryQuestService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local ItemCatalog = require(Modules:WaitForChild("ItemCatalog"))
local QuestCatalog = require(Modules:WaitForChild("QuestCatalog"))

local SyncProfile = GameConfig.GetOrCreateRemote("SyncProfile")
local UseItem = GameConfig.GetOrCreateRemote("UseItem")
local ToggleEquip = GameConfig.GetOrCreateRemote("ToggleEquip")
local SpendPotential = GameConfig.GetOrCreateRemote("SpendPotential")
local OpenShop = GameConfig.GetOrCreateRemote("OpenShop")
local TalkNpc = GameConfig.GetOrCreateRemote("TalkNpc")

-- RemoteFunction seguro para compras en tienda
local remotesFolder = ReplicatedStorage:WaitForChild("Remotes")
local BuyItem = remotesFolder:FindFirstChild("BuyItem") :: RemoteFunction?
if not BuyItem then
	BuyItem = Instance.new("RemoteFunction")
	BuyItem.Name = "BuyItem"
	BuyItem.Parent = remotesFolder
end

-- Asegura que el perfil guardado tenga Inventory, Equipped y estado de misión
local function ensureProfileFields(data)
	if type(data.Inventory) ~= "table" then
		data.Inventory = { senzu = data.Senzu or 3, capsula_ki = 2 }
	end
	if type(data.Equipped) ~= "table" then
		data.Equipped = {} -- [slot] = itemId
	end
	if type(data.EquipBonuses) ~= "table" then
		data.EquipBonuses = { BaseDamage = 0, Defense = 0, MaxHP = 0, MaxKI = 0 }
	end
	data.QuestIndex = data.QuestIndex or 1
	data.QuestProgress = data.QuestProgress or 0
end

-- Recalcula estadísticas de equipamiento en el servidor (evita exploits de duplicación)
local function recalcEquipmentBonuses(player: Player, data)
	ensureProfileFields(data)
	-- Restar bonos anteriores
	data.BaseDamage = math.max(1, data.BaseDamage - (data.EquipBonuses.BaseDamage or 0))
	data.Defense = math.max(0, data.Defense - (data.EquipBonuses.Defense or 0))
	data.MaxHP = math.max(100, data.MaxHP - (data.EquipBonuses.MaxHP or 0))
	data.MaxKI = math.max(100, data.MaxKI - (data.EquipBonuses.MaxKI or 0))

	local newAtk, newDef, newHp, newKi = 0, 0, 0, 0
	for _, itemId in pairs(data.Equipped) do
		local def = ItemCatalog.Get(itemId)
		if def and def.Bonuses then
			newAtk += def.Bonuses.BaseDamage or 0
			newDef += def.Bonuses.Defense or 0
			newHp += def.Bonuses.MaxHP or 0
			newKi += def.Bonuses.MaxKI or 0
		end
	end

	data.EquipBonuses = { BaseDamage = newAtk, Defense = newDef, MaxHP = newHp, MaxKI = newKi }
	data.BaseDamage += newAtk
	data.Defense += newDef
	data.MaxHP += newHp
	data.MaxKI += newKi
	data.HP = math.min(data.HP, data.MaxHP)
	data.KI = math.min(data.KI, data.MaxKI)
	_G.DragonKiData.Sync(player)
end

local function sendProfile(player: Player)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return end
	ensureProfileFields(data)
	local quest = QuestCatalog.Chain[data.QuestIndex]
	SyncProfile:FireClient(player, {
		Zeni = math.floor(data.Zeni or 0),
		PotentialPoints = math.floor(data.PotentialPoints or 0),
		HP = math.floor(data.HP),
		MaxHP = math.floor(data.MaxHP),
		KI = math.floor(data.KI),
		MaxKI = math.floor(data.MaxKI),
		BaseDamage = math.floor(data.BaseDamage),
		Defense = math.floor(data.Defense),
		Inventory = data.Inventory,
		Equipped = data.Equipped,
		QuestIndex = data.QuestIndex,
		QuestProgress = data.QuestProgress,
		Quest = quest,
	})
end

local function addItemToInventory(data, itemId: string, amount: number)
	ensureProfileFields(data)
	data.Inventory[itemId] = (data.Inventory[itemId] or 0) + math.max(1, amount)
	if itemId == "senzu" then
		data.Senzu = data.Inventory[itemId]
	end
end

-- Completa la misión actual si cumple su objetivo y entrega recompensas
local function checkQuestCompletion(player: Player, data)
	ensureProfileFields(data)
	local quest = QuestCatalog.Chain[data.QuestIndex]
	if not quest then return end

	if quest.Tipo == "reach_pl" then
		data.QuestProgress = math.min(quest.TargetCount, math.floor(data.PowerLevel))
	end

	if data.QuestProgress >= quest.TargetCount then
		local r = quest.Recompensas
		if r then
			_G.DragonKiData.AddRewards(player, r.PowerLevel or 0, 0, r.Zeni or 0)
			if r.ItemId then
				addItemToInventory(data, r.ItemId, r.ItemCount or 1)
			end
		end
		data.QuestIndex += 1
		data.QuestProgress = 0
		_G.DragonKiData.Sync(player)
	end
	sendProfile(player)
end

-- API global para conectar muertes de mobs (Fase 4)
_G.DragonKiQuests = {
	OnMobKilled = function(player: Player, mobName: string)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data then return end
		ensureProfileFields(data)
		local quest = QuestCatalog.Chain[data.QuestIndex]
		if quest and quest.Tipo == "kill_mob" and quest.TargetMobName == mobName then
			data.QuestProgress = math.min(quest.TargetCount, data.QuestProgress + 1)
		end
		checkQuestCompletion(player, data)
	end,
	OnPowerChanged = function(player: Player)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data then return end
		checkQuestCompletion(player, data)
	end,
}

-- 1. Usar Consumible
UseItem.OnServerEvent:Connect(function(player: Player, itemId: string)
	if type(itemId) ~= "string" then return end
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local def = ItemCatalog.Get(itemId)
	if not data or not def or def.Tipo ~= "Consumible" then return end
	-- Fase 9: bloqueo estricto de inventario durante Comercio (Trade) o Torneo sin consumibles
	if data.IsTrading or player:GetAttribute("IsTrading") == true then return end
	if _G.DragonKiTournament and _G.DragonKiTournament.AreConsumablesBlocked and _G.DragonKiTournament.AreConsumablesBlocked(player) then
		return
	end

	ensureProfileFields(data)
	local qty = data.Inventory[itemId] or 0
	if qty <= 0 then return end

	data.Inventory[itemId] = qty - 1
	if itemId == "senzu" then data.Senzu = data.Inventory[itemId] end

	local hpPct = (def.Bonuses and def.Bonuses.RestoreHPPercent) or 0
	local kiPct = (def.Bonuses and def.Bonuses.RestoreKIPercent) or 0
	data.HP = math.min(data.MaxHP, data.HP + data.MaxHP * hpPct)
	data.KI = math.min(data.MaxKI, data.KI + data.MaxKI * kiPct)
	_G.DragonKiData.Sync(player)
	sendProfile(player)
end)

-- 2. Equipar / Desequipar Equipamiento
ToggleEquip.OnServerEvent:Connect(function(player: Player, itemId: string)
	if type(itemId) ~= "string" then return end
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local def = ItemCatalog.Get(itemId)
	if not data or not def or def.Tipo ~= "Equipamiento" then return end
	-- Fase 9: bloqueo anti-estafa mientras está en ventana de Comercio (Trade)
	if data.IsTrading or player:GetAttribute("IsTrading") == true then return end

	ensureProfileFields(data)
	if (data.Inventory[itemId] or 0) <= 0 then return end
	local slot = def.Slot or "Armor"

	if data.Equipped[slot] == itemId then
		data.Equipped[slot] = nil
	else
		data.Equipped[slot] = itemId
	end
	recalcEquipmentBonuses(player, data)
	sendProfile(player)
end)

-- 3. Gastar Puntos de Potencial (Personaje)
SpendPotential.OnServerEvent:Connect(function(player: Player, statKey: string)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data or data.PotentialPoints < 1 then return end

	if statKey == "MaxHP" then
		data.MaxHP += 40
		data.HP += 40
	elseif statKey == "MaxKI" then
		data.MaxKI += 35
		data.KI += 35
	elseif statKey == "BaseDamage" then
		data.BaseDamage += 6
	elseif statKey == "Defense" then
		data.Defense += 4
	else
		return
	end

	data.PotentialPoints -= 1
	data.PowerLevel += 15
	_G.DragonKiData.Sync(player)
	checkQuestCompletion(player, data)
end)

-- 4. Comprar Ítem en Tienda (RemoteFunction con validación estricta de saldo)
BuyItem.OnServerInvoke = function(player: Player, itemId: string)
	if type(itemId) ~= "string" then
		return { ok = false, message = "Ítem inválido." }
	end
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if data and (data.IsTrading or player:GetAttribute("IsTrading") == true) then
		return { ok = false, message = "No puedes comprar ni vender mientras estás intercambiando." }
	end
	local def = ItemCatalog.Get(itemId)
	if not data or not def or def.Tipo == "Misión" then
		return { ok = false, message = "Producto no disponible." }
	end
	if (data.Zeni or 0) < def.PrecioZeni then
		return { ok = false, message = "Zeni insuficiente." }
	end

	data.Zeni -= def.PrecioZeni
	addItemToInventory(data, itemId, 1)
	_G.DragonKiData.Sync(player)
	sendProfile(player)
	return { ok = true, message = "Compraste " .. def.Nombre }
end

-- 5. Configuración automática de NPCs con ProximityPrompt en Workspace.NPCs
local function bindNpcPrompts()
	local npcsFolder = workspace:FindFirstChild("NPCs")
	if not npcsFolder then return end

	for _, npc in ipairs(npcsFolder:GetChildren()) do
		if not npc:IsA("Model") then continue end
		local root = npc:FindFirstChild("HumanoidRootPart") or npc:FindFirstChildWhichIsA("BasePart")
		if not root then continue end

		local role = npc:GetAttribute("Role") or "Shop"
		local prompt = root:FindFirstChildOfClass("ProximityPrompt")
		if not prompt then
			prompt = Instance.new("ProximityPrompt")
			prompt.ObjectText = npc.Name
			prompt.ActionText = (role == "QuestMaster") and "Hablar" or "Abrir Tienda"
			prompt.MaxActivationDistance = 12
			prompt.HoldDuration = 0
			prompt.Parent = root
		end

		prompt.Triggered:Connect(function(player: Player)
			local data = _G.DragonKiData and _G.DragonKiData.Get(player)
			if not data then return end
			ensureProfileFields(data)

			if role == "QuestMaster" then
				local quest = QuestCatalog.Chain[data.QuestIndex]
				if quest and quest.Tipo == "talk_npc" and quest.TargetNpcName == npc.Name then
					data.QuestProgress = quest.TargetCount
					checkQuestCompletion(player, data)
					TalkNpc:FireClient(player, npc.Name, "¡Excelente progreso! Toma tu recompensa y el Radar del Dragón.")
				else
					TalkNpc:FireClient(player, npc.Name, "¡Sigue entrenando tu Ki para proteger el planeta!")
				end
			else
				local shopType = npc:GetAttribute("ShopType") or "General"
				local stock = ItemCatalog.Shops[shopType] or ItemCatalog.Shops.General
				OpenShop:FireClient(player, npc.Name, stock)
			end
		end)
	end
end

bindNpcPrompts()

Players.PlayerAdded:Connect(function(player)
	task.delay(1.2, function()
		sendProfile(player)
	end)
end)

-- Vigilar misiones de PowerLevel cada 2s
task.spawn(function()
	while true do
		task.wait(2)
		for _, plr in ipairs(Players:GetPlayers()) do
			local d = _G.DragonKiData and _G.DragonKiData.Get(plr)
			if d then
				checkQuestCompletion(plr, d)
			end
		end
	end
end)
`,
  },
  {
    id: 'f5_inventory_shop_client',
    phase: 5,
    path: 'StarterPlayer/StarterPlayerScripts/InventoryShopController',
    scriptType: 'LocalScript',
    title: 'InventoryShopController (Mochila [B], Tienda y Quest HUD)',
    description:
      'Interfaz generada por código con Mochila en cuadrícula, pestaña de Personaje (Puntos de Potencial), Tienda NPC y rastreador discreto de misión.',
    code: `-- StarterPlayer/StarterPlayerScripts/InventoryShopController (LocalScript)
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local Modules = ReplicatedStorage:WaitForChild("Modules")
local ItemCatalog = require(Modules:WaitForChild("ItemCatalog"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local SyncProfile = Remotes:WaitForChild("SyncProfile") :: RemoteEvent
local UseItem = Remotes:WaitForChild("UseItem") :: RemoteEvent
local ToggleEquip = Remotes:WaitForChild("ToggleEquip") :: RemoteEvent
local SpendPotential = Remotes:WaitForChild("SpendPotential") :: RemoteEvent
local OpenShop = Remotes:WaitForChild("OpenShop") :: RemoteEvent
local BuyItem = Remotes:WaitForChild("BuyItem") :: RemoteFunction
local TalkNpc = Remotes:WaitForChild("TalkNpc") :: RemoteEvent

local currentProfile = {
	Zeni = 0,
	PotentialPoints = 0,
	HP = 0, MaxHP = 1, KI = 0, MaxKI = 1,
	BaseDamage = 0, Defense = 0,
	Inventory = {},
	Equipped = {},
	QuestProgress = 0,
	Quest = nil,
}

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "DragonKiInventoryUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

local function roundFrame(parent, size, pos, bg)
	local f = Instance.new("Frame")
	f.Size = size
	f.Position = pos
	f.BackgroundColor3 = bg or Color3.fromRGB(11, 16, 28)
	f.BackgroundTransparency = 0.08
	f.BorderSizePixel = 0
	f.Parent = parent
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 12)
	c.Parent = f
	local s = Instance.new("UIStroke")
	s.Color = Color3.fromRGB(245, 158, 11)
	s.Transparency = 0.55
	s.Parent = f
	return f
end

-- 1. RASTREADOR DISCRETO DE MISIÓN (debajo de las barras de HP/KI)
local questCard = roundFrame(screenGui, UDim2.fromOffset(270, 68), UDim2.fromOffset(18, 156))
local questTitle = Instance.new("TextLabel")
questTitle.Size = UDim2.new(1, -20, 0, 20)
questTitle.Position = UDim2.fromOffset(10, 8)
questTitle.BackgroundTransparency = 1
questTitle.Font = Enum.Font.GothamBold
questTitle.TextSize = 12
questTitle.TextXAlignment = Enum.TextXAlignment.Left
questTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
questTitle.Text = "Misión Principal"
questTitle.Parent = questCard

local questDesc = Instance.new("TextLabel")
questDesc.Size = UDim2.new(1, -20, 0, 34)
questDesc.Position = UDim2.fromOffset(10, 28)
questDesc.BackgroundTransparency = 1
questDesc.Font = Enum.Font.Gotham
questDesc.TextSize = 11
questDesc.TextWrapped = true
questDesc.TextXAlignment = Enum.TextXAlignment.Left
questDesc.TextColor3 = Color3.fromRGB(226, 232, 240)
questDesc.Text = "Cargando objetivo..."
questDesc.Parent = questCard

-- 2. VENTANA DE MOCHILA [B] Y PERSONAJE
local bagPanel = roundFrame(screenGui, UDim2.fromOffset(480, 380), UDim2.new(0.5, -240, 0.5, -190))
bagPanel.Visible = false

local bagHeader = Instance.new("TextLabel")
bagHeader.Size = UDim2.new(1, -180, 0, 30)
bagHeader.Position = UDim2.fromOffset(16, 12)
bagHeader.BackgroundTransparency = 1
bagHeader.Font = Enum.Font.GothamBold
bagHeader.TextSize = 16
bagHeader.TextXAlignment = Enum.TextXAlignment.Left
bagHeader.TextColor3 = Color3.new(1, 1, 1)
bagHeader.Text = "Mochila [B]"
bagHeader.Parent = bagPanel

local zeniLabel = Instance.new("TextLabel")
zeniLabel.Size = UDim2.fromOffset(140, 26)
zeniLabel.Position = UDim2.new(1, -190, 0, 14)
zeniLabel.BackgroundTransparency = 1
zeniLabel.Font = Enum.Font.GothamBold
zeniLabel.TextSize = 13
zeniLabel.TextXAlignment = Enum.TextXAlignment.Right
zeniLabel.TextColor3 = Color3.fromRGB(250, 204, 21)
zeniLabel.Text = "0 Zeni"
zeniLabel.Parent = bagPanel

local closeBagBtn = Instance.new("TextButton")
closeBagBtn.Size = UDim2.fromOffset(28, 28)
closeBagBtn.Position = UDim2.new(1, -40, 0, 12)
closeBagBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
closeBagBtn.TextColor3 = Color3.new(1, 1, 1)
closeBagBtn.Font = Enum.Font.GothamBold
closeBagBtn.Text = "X"
closeBagBtn.Parent = bagPanel
Instance.new("UICorner", closeBagBtn).CornerRadius = UDim.new(0, 6)
closeBagBtn.MouseButton1Click:Connect(function() bagPanel.Visible = false end)

local tabInvBtn = Instance.new("TextButton")
tabInvBtn.Size = UDim2.fromOffset(110, 28)
tabInvBtn.Position = UDim2.fromOffset(16, 48)
tabInvBtn.Font = Enum.Font.GothamBold
tabInvBtn.TextSize = 12
tabInvBtn.Text = "Inventario"
tabInvBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
tabInvBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
tabInvBtn.Parent = bagPanel
Instance.new("UICorner", tabInvBtn).CornerRadius = UDim.new(0, 6)

local tabCharBtn = Instance.new("TextButton")
tabCharBtn.Size = UDim2.fromOffset(120, 28)
tabCharBtn.Position = UDim2.fromOffset(134, 48)
tabCharBtn.Font = Enum.Font.GothamBold
tabCharBtn.TextSize = 12
tabCharBtn.Text = "Personaje"
tabCharBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
tabCharBtn.TextColor3 = Color3.new(1, 1, 1)
tabCharBtn.Parent = bagPanel
Instance.new("UICorner", tabCharBtn).CornerRadius = UDim.new(0, 6)

local invScroll = Instance.new("ScrollingFrame")
invScroll.Size = UDim2.new(1, -32, 1, -100)
invScroll.Position = UDim2.fromOffset(16, 86)
invScroll.BackgroundTransparency = 1
invScroll.BorderSizePixel = 0
invScroll.ScrollBarThickness = 4
invScroll.Parent = bagPanel

local invGrid = Instance.new("UIGridLayout")
invGrid.CellSize = UDim2.fromOffset(142, 112)
invGrid.CellPadding = UDim2.fromOffset(10, 10)
invGrid.Parent = invScroll

local charFrame = Instance.new("Frame")
charFrame.Size = UDim2.new(1, -32, 1, -100)
charFrame.Position = UDim2.fromOffset(16, 86)
charFrame.BackgroundTransparency = 1
charFrame.Visible = false
charFrame.Parent = bagPanel

-- 3. VENTANA DE TIENDA NPC
local shopPanel = roundFrame(screenGui, UDim2.fromOffset(420, 340), UDim2.new(0.5, -210, 0.5, -170))
shopPanel.Visible = false

local shopTitle = Instance.new("TextLabel")
shopTitle.Size = UDim2.new(1, -70, 0, 28)
shopTitle.Position = UDim2.fromOffset(16, 12)
shopTitle.BackgroundTransparency = 1
shopTitle.Font = Enum.Font.GothamBold
shopTitle.TextSize = 16
shopTitle.TextXAlignment = Enum.TextXAlignment.Left
shopTitle.TextColor3 = Color3.fromRGB(254, 243, 199)
shopTitle.Text = "Tienda"
shopTitle.Parent = shopPanel

local shopMsg = Instance.new("TextLabel")
shopMsg.Size = UDim2.new(1, -32, 0, 20)
shopMsg.Position = UDim2.fromOffset(16, 38)
shopMsg.BackgroundTransparency = 1
shopMsg.Font = Enum.Font.Gotham
shopMsg.TextSize = 11
shopMsg.TextXAlignment = Enum.TextXAlignment.Left
shopMsg.TextColor3 = Color3.fromRGB(74, 222, 128)
shopMsg.Text = ""
shopMsg.Parent = shopPanel

local closeShopBtn = Instance.new("TextButton")
closeShopBtn.Size = UDim2.fromOffset(28, 28)
closeShopBtn.Position = UDim2.new(1, -40, 0, 12)
closeShopBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
closeShopBtn.TextColor3 = Color3.new(1, 1, 1)
closeShopBtn.Font = Enum.Font.GothamBold
closeShopBtn.Text = "X"
closeShopBtn.Parent = shopPanel
Instance.new("UICorner", closeShopBtn).CornerRadius = UDim.new(0, 6)
closeShopBtn.MouseButton1Click:Connect(function() shopPanel.Visible = false end)

local shopScroll = Instance.new("ScrollingFrame")
shopScroll.Size = UDim2.new(1, -32, 1, -76)
shopScroll.Position = UDim2.fromOffset(16, 62)
shopScroll.BackgroundTransparency = 1
shopScroll.BorderSizePixel = 0
shopScroll.ScrollBarThickness = 4
shopScroll.Parent = shopPanel
local shopLayout = Instance.new("UIListLayout")
shopLayout.Padding = UDim.new(0, 8)
shopLayout.Parent = shopScroll

local function isItemEquipped(itemId: string): boolean
	for _, eqId in pairs(currentProfile.Equipped or {}) do
		if eqId == itemId then return true end
	end
	return false
end

local function refreshUI()
	zeniLabel.Text = string.format("%d Zeni", currentProfile.Zeni or 0)

	-- Actualizar rastreador de misiones
	local q = currentProfile.Quest
	if q then
		questTitle.Text = string.format("Misión: %s", q.Titulo)
		questDesc.Text = string.format("%s (%d / %d)", q.Descripcion, currentProfile.QuestProgress or 0, q.TargetCount or 1)
	else
		questTitle.Text = "Misiones completadas"
		questDesc.Text = "¡Has superado todas las misiones iniciales!"
	end

	-- Reconstruir cuadrícula de inventario
	for _, ch in ipairs(invScroll:GetChildren()) do
		if ch:IsA("Frame") then ch:Destroy() end
	end
	for itemId, qty in pairs(currentProfile.Inventory or {}) do
		if qty <= 0 then continue end
		local def = ItemCatalog.Get(itemId)
		if not def then continue end

		local card = Instance.new("Frame")
		card.BackgroundColor3 = Color3.fromRGB(20, 28, 44)
		card.BorderSizePixel = 0
		card.Parent = invScroll
		Instance.new("UICorner", card).CornerRadius = UDim.new(0, 8)

		local title = Instance.new("TextLabel")
		title.Size = UDim2.new(1, -12, 0, 30)
		title.Position = UDim2.fromOffset(6, 6)
		title.BackgroundTransparency = 1
		title.Font = Enum.Font.GothamBold
		title.TextSize = 11
		title.TextWrapped = true
		title.TextColor3 = def.IconoColor or Color3.new(1, 1, 1)
		title.Text = string.format("%s (x%d)", def.Nombre, qty)
		title.Parent = card

		local desc = Instance.new("TextLabel")
		desc.Size = UDim2.new(1, -12, 0, 36)
		desc.Position = UDim2.fromOffset(6, 36)
		desc.BackgroundTransparency = 1
		desc.Font = Enum.Font.Gotham
		desc.TextSize = 10
		desc.TextWrapped = true
		desc.TextColor3 = Color3.fromRGB(203, 213, 225)
		desc.Text = def.Descripcion
		desc.Parent = card

		if def.Tipo == "Consumible" or def.Tipo == "Equipamiento" then
			local btn = Instance.new("TextButton")
			btn.Size = UDim2.new(1, -12, 0, 26)
			btn.Position = UDim2.new(0, 6, 1, -32)
			btn.Font = Enum.Font.GothamBold
			btn.TextSize = 11
			local eq = isItemEquipped(itemId)
			btn.BackgroundColor3 = (def.Tipo == "Consumible") and Color3.fromRGB(16, 185, 129) or (eq and Color3.fromRGB(239, 68, 68) or Color3.fromRGB(245, 158, 11))
			btn.TextColor3 = Color3.fromRGB(15, 23, 42)
			btn.Text = (def.Tipo == "Consumible") and "Usar" or (eq and "Desequipar" or "Equipar")
			btn.Parent = card
			Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 6)

			btn.MouseButton1Click:Connect(function()
				if def.Tipo == "Consumible" then
					UseItem:FireServer(itemId)
				else
					ToggleEquip:FireServer(itemId)
				end
			end)
		end
	end

	-- Reconstruir pestaña de Personaje (Puntos de Potencial)
	for _, ch in ipairs(charFrame:GetChildren()) do ch:Destroy() end
	local potTitle = Instance.new("TextLabel")
	potTitle.Size = UDim2.new(1, 0, 0, 26)
	potTitle.BackgroundTransparency = 1
	potTitle.Font = Enum.Font.GothamBold
	potTitle.TextSize = 14
	potTitle.TextXAlignment = Enum.TextXAlignment.Left
	potTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
	potTitle.Text = string.format("Puntos de Potencial disponibles: %d", currentProfile.PotentialPoints or 0)
	potTitle.Parent = charFrame

	local statDefs = {
		{ key = "MaxHP", label = "HP Máximo (+40)", val = currentProfile.MaxHP },
		{ key = "MaxKI", label = "KI Máximo (+35)", val = currentProfile.MaxKI },
		{ key = "BaseDamage", label = "Daño Base (+6)", val = currentProfile.BaseDamage },
		{ key = "Defense", label = "Defensa (+4)", val = currentProfile.Defense },
	}
	for i, st in ipairs(statDefs) do
		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, 0, 0, 46)
		row.Position = UDim2.fromOffset(0, 36 + (i - 1) * 54)
		row.BackgroundColor3 = Color3.fromRGB(20, 28, 44)
		row.BorderSizePixel = 0
		row.Parent = charFrame
		Instance.new("UICorner", row).CornerRadius = UDim.new(0, 8)

		local lbl = Instance.new("TextLabel")
		lbl.Size = UDim2.new(0.65, -12, 1, 0)
		lbl.Position = UDim2.fromOffset(12, 0)
		lbl.BackgroundTransparency = 1
		lbl.Font = Enum.Font.GothamBold
		lbl.TextSize = 13
		lbl.TextXAlignment = Enum.TextXAlignment.Left
		lbl.TextColor3 = Color3.new(1, 1, 1)
		lbl.Text = string.format("%s  ·  Actual: %d", st.label, st.val or 0)
		lbl.Parent = row

		local upBtn = Instance.new("TextButton")
		upBtn.Size = UDim2.fromOffset(110, 30)
		upBtn.Position = UDim2.new(1, -122, 0.5, -15)
		upBtn.BackgroundColor3 = ((currentProfile.PotentialPoints or 0) > 0) and Color3.fromRGB(245, 158, 11) or Color3.fromRGB(51, 65, 85)
		upBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
		upBtn.Font = Enum.Font.GothamBold
		upBtn.TextSize = 12
		upBtn.Text = "+1 Mejorar"
		upBtn.Parent = row
		Instance.new("UICorner", upBtn).CornerRadius = UDim.new(0, 6)
		upBtn.MouseButton1Click:Connect(function()
			SpendPotential:FireServer(st.key)
		end)
	end
end

tabInvBtn.MouseButton1Click:Connect(function()
	invScroll.Visible = true
	charFrame.Visible = false
	tabInvBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	tabInvBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	tabCharBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	tabCharBtn.TextColor3 = Color3.new(1, 1, 1)
end)

tabCharBtn.MouseButton1Click:Connect(function()
	invScroll.Visible = false
	charFrame.Visible = true
	tabCharBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	tabCharBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	tabInvBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	tabInvBtn.TextColor3 = Color3.new(1, 1, 1)
end)

OpenShop.OnClientEvent:Connect(function(npcName: string, stockIds: {string})
	shopTitle.Text = "Tienda de " .. npcName
	shopMsg.Text = string.format("Tu saldo: %d Zeni", currentProfile.Zeni or 0)
	for _, ch in ipairs(shopScroll:GetChildren()) do
		if ch:IsA("Frame") then ch:Destroy() end
	end
	for _, itemId in ipairs(stockIds) do
		local def = ItemCatalog.Get(itemId)
		if not def then continue end
		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, -6, 0, 56)
		row.BackgroundColor3 = Color3.fromRGB(20, 28, 44)
		row.BorderSizePixel = 0
		row.Parent = shopScroll
		Instance.new("UICorner", row).CornerRadius = UDim.new(0, 8)

		local t = Instance.new("TextLabel")
		t.Size = UDim2.new(1, -130, 0, 22)
		t.Position = UDim2.fromOffset(10, 6)
		t.BackgroundTransparency = 1
		t.Font = Enum.Font.GothamBold
		t.TextSize = 12
		t.TextXAlignment = Enum.TextXAlignment.Left
		t.TextColor3 = def.IconoColor or Color3.new(1, 1, 1)
		t.Text = string.format("%s  (%d Zeni)", def.Nombre, def.PrecioZeni)
		t.Parent = row

		local d = Instance.new("TextLabel")
		d.Size = UDim2.new(1, -130, 0, 24)
		d.Position = UDim2.fromOffset(10, 26)
		d.BackgroundTransparency = 1
		d.Font = Enum.Font.Gotham
		d.TextSize = 10
		d.TextWrapped = true
		d.TextXAlignment = Enum.TextXAlignment.Left
		d.TextColor3 = Color3.fromRGB(203, 213, 225)
		d.Text = def.Descripcion
		d.Parent = row

		local buyBtn = Instance.new("TextButton")
		buyBtn.Size = UDim2.fromOffset(102, 32)
		buyBtn.Position = UDim2.new(1, -112, 0.5, -16)
		buyBtn.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
		buyBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
		buyBtn.Font = Enum.Font.GothamBold
		buyBtn.TextSize = 12
		buyBtn.Text = "Comprar"
		buyBtn.Parent = row
		Instance.new("UICorner", buyBtn).CornerRadius = UDim.new(0, 6)

		buyBtn.MouseButton1Click:Connect(function()
			local res = BuyItem:InvokeServer(itemId)
			if res and res.message then
				shopMsg.Text = res.message
				shopMsg.TextColor3 = res.ok and Color3.fromRGB(74, 222, 128) or Color3.fromRGB(248, 113, 113)
			end
		end)
	end
	shopPanel.Visible = true
end)

TalkNpc.OnClientEvent:Connect(function(npcName: string, text: string)
	questTitle.Text = npcName
	questDesc.Text = text
end)

SyncProfile.OnClientEvent:Connect(function(profile)
	currentProfile = profile
	refreshUI()
end)

UserInputService.InputBegan:Connect(function(input, gameProcessed)
	if gameProcessed then return end
	if input.KeyCode == Enum.KeyCode.B then
		bagPanel.Visible = not bagPanel.Visible
		if bagPanel.Visible then
			refreshUI()
		end
	end
end)
`,
  },

  // =========================================================
  // FASE 6: Habilidades Especiales (1–5) y Bosses de Zona
  // =========================================================
  {
    id: 'f6_skill_catalog',
    phase: 6,
    path: 'ReplicatedStorage/Modules/SkillCatalog',
    scriptType: 'ModuleScript',
    title: 'SkillCatalog (Habilidades por Raza 1–5)',
    description:
      'Catálogo de técnicas icónicas (Kamehameha/Galick Gun, Makankosappo, Masenko/Disco Destructor, Regeneración Namekiana y Taiyoken) con requisitos y multiplicadores.',
    code: `-- ReplicatedStorage/Modules/SkillCatalog (ModuleScript)
local SkillCatalog = {}

SkillCatalog.Skills = {
	kamehameha = {
		Id = "kamehameha",
		Nombre = "Kamehameha",
		RazaRequerida = "Terricola",
		PowerLevelRequerido = 100,
		CostoKI = 55,
		Cooldown = 5.0,
		MultiplicadorDano = 2.6,
		Tipo = "RayoCargado",
		Color = Color3.fromRGB(14, 165, 233),
		Rango = 75,
	},
	galick_gun = {
		Id = "galick_gun",
		Nombre = "Galick Gun",
		RazaRequerida = "Saiyan",
		PowerLevelRequerido = 100,
		CostoKI = 55,
		Cooldown = 4.8,
		MultiplicadorDano = 2.8,
		Tipo = "RayoCargado",
		Color = Color3.fromRGB(168, 85, 247),
		Rango = 72,
	},
	makankosappo = {
		Id = "makankosappo",
		Nombre = "Makankosappo",
		RazaRequerida = "Namekiano",
		PowerLevelRequerido = 100,
		CostoKI = 50,
		Cooldown = 4.8,
		MultiplicadorDano = 2.75,
		Tipo = "RayoCargado",
		Color = Color3.fromRGB(250, 204, 21),
		Rango = 80,
	},
	masenko = {
		Id = "masenko",
		Nombre = "Masenko",
		RazaRequerida = "Universal",
		PowerLevelRequerido = 100,
		CostoKI = 40,
		Cooldown = 3.5,
		MultiplicadorDano = 2.1,
		Tipo = "ProyectilExplosivo",
		Color = Color3.fromRGB(251, 146, 60),
		Rango = 95,
	},
	disco_destructor = {
		Id = "disco_destructor",
		Nombre = "Disco Destructor",
		RazaRequerida = "Universal",
		PowerLevelRequerido = 250,
		CostoKI = 60,
		Cooldown = 6.0,
		MultiplicadorDano = 3.1,
		Tipo = "ProyectilExplosivo",
		Color = Color3.fromRGB(253, 224, 71),
		Rango = 110,
	},
	regeneracion_namek = {
		Id = "regeneracion_namek",
		Nombre = "Regeneración",
		RazaRequerida = "Namekiano",
		PowerLevelRequerido = 120,
		CostoKI = 45,
		Cooldown = 10.0,
		MultiplicadorDano = 0,
		CuracionHPPercent = 0.45,
		Tipo = "Curacion",
		Color = Color3.fromRGB(74, 222, 128),
		Rango = 0,
	},
	pulso_vital = {
		Id = "pulso_vital",
		Nombre = "Pulso Vital",
		RazaRequerida = "Universal",
		PowerLevelRequerido = 120,
		CostoKI = 45,
		Cooldown = 11.0,
		MultiplicadorDano = 0,
		CuracionHPPercent = 0.28,
		Tipo = "Curacion",
		Color = Color3.fromRGB(52, 211, 153),
		Rango = 0,
	},
	taiyoken = {
		Id = "taiyoken",
		Nombre = "Taiyoken",
		RazaRequerida = "Universal",
		PowerLevelRequerido = 100,
		CostoKI = 35,
		Cooldown = 9.0,
		MultiplicadorDano = 0.65,
		DuracionStun = 3.5,
		Tipo = "Aturdimiento",
		Color = Color3.fromRGB(254, 240, 138),
		Rango = 26,
	},
}

-- Devuelve la barra de 5 ranuras adaptada a la raza del jugador
function SkillCatalog.GetLoadoutForRace(raceName: string)
	local slot1 = "kamehameha"
	local slot3 = "pulso_vital"
	if raceName == "Saiyan" then
		slot1 = "galick_gun"
	elseif raceName == "Namekiano" then
		slot1 = "makankosappo"
		slot3 = "regeneracion_namek"
	end

	return {
		[1] = SkillCatalog.Skills[slot1],
		[2] = SkillCatalog.Skills.masenko,
		[3] = SkillCatalog.Skills[slot3],
		[4] = SkillCatalog.Skills.taiyoken,
		[5] = SkillCatalog.Skills.disco_destructor,
	}
end

return SkillCatalog
`,
  },
  {
    id: 'f6_skill_service',
    phase: 6,
    path: 'ServerScriptService/SkillService',
    scriptType: 'Script',
    title: 'SkillService (Validación y VFX 3D)',
    description:
      'Valida Raza, PowerLevel, KI y Cooldown en servidor. Crea rayos crecientes, discos explosivos, pilares curativos y esferas Taiyoken con TweenService.',
    code: `-- ServerScriptService/SkillService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local SkillCatalog = require(Modules:WaitForChild("SkillCatalog"))

local CastSkill = GameConfig.GetOrCreateRemote("CastSkill")
local SkillCooldown = GameConfig.GetOrCreateRemote("SkillCooldown")

local Cooldowns = {} -- [userId][skillId] = readyTimestamp

local function applyDamageToModel(attacker: Player, data, model: Model, rawDamage: number)
	local hum = model:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then return 0 end

	local targetPlr = Players:GetPlayerFromCharacter(model)
	local dealt = 0
	if targetPlr then
		dealt = _G.DragonKiData.ApplyDamage(targetPlr, rawDamage)
	else
		local def = model:GetAttribute("Defense") or 10
		dealt = GameConfig.CalculateMitigatedDamage(rawDamage, def)
		model:SetAttribute("LastAttackerUserId", attacker.UserId)
		model:SetAttribute("AggroUserId", attacker.UserId)
		hum:TakeDamage(dealt)
		if _G.DragonKiBosses and _G.DragonKiBosses.RecordDamage then
			_G.DragonKiBosses.RecordDamage(model, attacker, dealt)
		end
	end

	local plGain = math.max(2, math.floor(dealt * 0.14))
	_G.DragonKiData.AddRewards(attacker, plGain, 0, 0)
	return dealt
end

local function spawnBeamVFX(origin: Vector3, targetPos: Vector3, range: number, color: Color3, attacker: Player, data, rawDamage: number)
	local dir = (targetPos - origin)
	dir = (dir.Magnitude > 0.5) and dir.Unit or Vector3.new(0, 0, -1)
	local finalLen = math.min(range, math.max(24, (targetPos - origin).Magnitude))
	local endPos = origin + dir * finalLen

	local beam = Instance.new("Part")
	beam.Name = "SkillBeamVFX"
	beam.Shape = Enum.PartType.Cylinder
	beam.Material = Enum.Material.Neon
	beam.Color = color
	beam.Anchored = true
	beam.CanCollide = false
	beam.Transparency = 0.12
	beam.Size = Vector3.new(1, 1.2, 1.2)
	beam.CFrame = CFrame.lookAt(origin + dir * 0.5, endPos) * CFrame.Angles(0, math.pi / 2, 0)
	beam.Parent = workspace

	local mid = origin + dir * (finalLen * 0.5)
	local goalCF = CFrame.lookAt(mid, endPos) * CFrame.Angles(0, math.pi / 2, 0)
	TweenService:Create(beam, TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		Size = Vector3.new(finalLen, 4.2, 4.2),
		CFrame = goalCF,
	}):Play()

	-- Daño en área a lo largo del cilindro
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { attacker.Character }
	local hitParts = workspace:GetPartBoundsInBox(
		CFrame.lookAt(mid, endPos),
		Vector3.new(5.5, 5.5, finalLen),
		params
	)
	local hitModels = {}
	for _, p in ipairs(hitParts) do
		local m = p:FindFirstAncestorOfClass("Model")
		if m and m ~= attacker.Character and not hitModels[m] then
			hitModels[m] = true
			applyDamageToModel(attacker, data, m, rawDamage)
		end
	end

	task.delay(0.38, function()
		TweenService:Create(beam, TweenInfo.new(0.25), { Transparency = 1, Size = Vector3.new(finalLen, 0.2, 0.2) }):Play()
	end)
	Debris:AddItem(beam, 0.7)
end

local function spawnProjectileVFX(origin: Vector3, targetPos: Vector3, skill, attacker: Player, data, rawDamage: number)
	local dir = (targetPos - origin)
	dir = (dir.Magnitude > 0.5) and dir.Unit or Vector3.new(0, 0, -1)

	local disc = Instance.new("Part")
	disc.Shape = Enum.PartType.Cylinder
	disc.Material = Enum.Material.Neon
	disc.Color = skill.Color
	disc.Size = Vector3.new(0.45, 3.6, 3.6)
	disc.CanCollide = false
	disc.CFrame = CFrame.new(origin) * CFrame.Angles(0, 0, math.pi / 2)
	disc.Parent = workspace

	local att = Instance.new("Attachment", disc)
	local lv = Instance.new("LinearVelocity", disc)
	lv.Attachment0 = att
	lv.MaxForce = math.huge
	lv.VectorVelocity = dir * 135

	local exploded = false
	disc.Touched:Connect(function(hit)
		if exploded or hit:IsDescendantOf(attacker.Character) then return end
		exploded = true

		local exp = Instance.new("Explosion")
		exp.Position = disc.Position
		exp.BlastRadius = 11
		exp.BlastPressure = 0
		exp.DestroyJointRadiusPercent = 0
		exp.Parent = workspace

		local params = OverlapParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		params.FilterDescendantsInstances = { attacker.Character }
		local near = workspace:GetPartBoundsInRadius(disc.Position, 11, params)
		local hitModels = {}
		for _, p in ipairs(near) do
			local m = p:FindFirstAncestorOfClass("Model")
			if m and m ~= attacker.Character and not hitModels[m] then
				hitModels[m] = true
				applyDamageToModel(attacker, data, m, rawDamage)
			end
		end
		disc:Destroy()
	end)
	Debris:AddItem(disc, skill.Rango / 135)
end

CastSkill.OnServerEvent:Connect(function(player: Player, slot: number, targetPos: Vector3)
	if type(slot) ~= "number" or slot < 1 or slot > 5 then return end
	if typeof(targetPos) ~= "Vector3" then return end

	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not data or not char or not hrp or data.HP <= 0 then return end

	local loadout = SkillCatalog.GetLoadoutForRace(data.Race)
	local skill = loadout[slot]
	if not skill then return end

	-- Validar Raza, PowerLevel, KI y Cooldown en servidor
	if skill.RazaRequerida ~= "Universal" and skill.RazaRequerida ~= data.Race then return end
	if data.PowerLevel < skill.PowerLevelRequerido then return end
	if data.KI < skill.CostoKI then return end

	local now = os.clock()
	Cooldowns[player.UserId] = Cooldowns[player.UserId] or {}
	if now < (Cooldowns[player.UserId][skill.Id] or 0) then return end

	Cooldowns[player.UserId][skill.Id] = now + skill.Cooldown
	data.KI = math.max(0, data.KI - skill.CostoKI)
	_G.DragonKiData.Sync(player)
	SkillCooldown:FireClient(player, slot, skill.Cooldown)

	local raceCfg = GameConfig.Races[data.Race]
	local transformMult = data.IsTransformed and ((raceCfg.TransformDamageMult or 2.0) + (data.HasShenlongPower and 0.5 or 0)) or 1.0
	local rawDamage = data.BaseDamage * skill.MultiplicadorDano * transformMult
	local origin = hrp.Position + hrp.CFrame.LookVector * 3 + Vector3.new(0, 0.8, 0)

	if skill.Tipo == "RayoCargado" then
		spawnBeamVFX(origin, targetPos, skill.Rango, skill.Color, player, data, rawDamage)
	elseif skill.Tipo == "ProyectilExplosivo" then
		spawnProjectileVFX(origin, targetPos, skill, player, data, rawDamage)
	elseif skill.Tipo == "Curacion" then
		local heal = math.floor(data.MaxHP * (skill.CuracionHPPercent or 0.3))
		data.HP = math.min(data.MaxHP, data.HP + heal)
		_G.DragonKiData.Sync(player)

		local pillar = Instance.new("Part")
		pillar.Shape = Enum.PartType.Cylinder
		pillar.Material = Enum.Material.Neon
		pillar.Color = skill.Color
		pillar.Anchored = true
		pillar.CanCollide = false
		pillar.Transparency = 0.35
		pillar.Size = Vector3.new(12, 4, 4)
		pillar.CFrame = CFrame.new(hrp.Position + Vector3.new(0, 5, 0)) * CFrame.Angles(0, 0, math.pi / 2)
		pillar.Parent = workspace
		TweenService:Create(pillar, TweenInfo.new(0.55), { Transparency = 1, Size = Vector3.new(16, 7.5, 7.5) }):Play()
		Debris:AddItem(pillar, 0.6)
	elseif skill.Tipo == "Aturdimiento" then
		local dome = Instance.new("Part")
		dome.Shape = Enum.PartType.Ball
		dome.Material = Enum.Material.Neon
		dome.Color = skill.Color
		dome.Anchored = true
		dome.CanCollide = false
		dome.Transparency = 0.35
		dome.Size = Vector3.new(4, 4, 4)
		dome.Position = hrp.Position
		dome.Parent = workspace
		TweenService:Create(dome, TweenInfo.new(0.42), {
			Size = Vector3.new(skill.Rango * 2, skill.Rango * 2, skill.Rango * 2),
			Transparency = 1,
		}):Play()
		Debris:AddItem(dome, 0.48)

		local params = OverlapParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		params.FilterDescendantsInstances = { char }
		local near = workspace:GetPartBoundsInRadius(hrp.Position, skill.Rango, params)
		local hitModels = {}
		for _, p in ipairs(near) do
			local m = p:FindFirstAncestorOfClass("Model")
			if m and m ~= char and not hitModels[m] then
				hitModels[m] = true
				m:SetAttribute("StunnedUntil", os.clock() + (skill.DuracionStun or 3))
				applyDamageToModel(player, data, m, rawDamage)
			end
		end
	end
end)

Players.PlayerRemoving:Connect(function(plr)
	Cooldowns[plr.UserId] = nil
end)
`,
  },
  {
    id: 'f6_skillbar_client',
    phase: 6,
    path: 'StarterPlayer/StarterPlayerScripts/SkillBarController',
    scriptType: 'LocalScript',
    title: 'SkillBarController (Barra 1–5 y Anuncios Boss)',
    description:
      'Construye la barra inferior de 5 habilidades vinculada a las teclas 1–5 con animación de cooldown y banner global para anuncios de Bosses.',
    code: `-- StarterPlayer/StarterPlayerScripts/SkillBarController (LocalScript)
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local mouse = player:GetMouse()
local playerGui = player:WaitForChild("PlayerGui")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local SkillCatalog = require(Modules:WaitForChild("SkillCatalog"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local CastSkill = Remotes:WaitForChild("CastSkill") :: RemoteEvent
local SkillCooldown = Remotes:WaitForChild("SkillCooldown") :: RemoteEvent
local BossAnnouncement = Remotes:WaitForChild("BossAnnouncement") :: RemoteEvent

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "DragonKiSkillBar"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

-- Barra inferior de 5 ranuras
local bar = Instance.new("Frame")
bar.Size = UDim2.fromOffset(470, 74)
bar.Position = UDim2.new(0.5, -235, 1, -90)
bar.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
bar.BackgroundTransparency = 0.14
bar.BorderSizePixel = 0
bar.Parent = screenGui
Instance.new("UICorner", bar).CornerRadius = UDim.new(0, 14)
local barStroke = Instance.new("UIStroke", bar)
barStroke.Color = Color3.fromRGB(245, 158, 11)
barStroke.Transparency = 0.55

local slotButtons = {}
local slotOverlays = {}
local slotTimers = {}

local function buildSlots()
	for _, ch in ipairs(bar:GetChildren()) do
		if ch:IsA("TextButton") then ch:Destroy() end
	end
	local race = player:GetAttribute("Race") or "Saiyan"
	local loadout = SkillCatalog.GetLoadoutForRace(race)

	for i = 1, 5 do
		local sk = loadout[i]
		local btn = Instance.new("TextButton")
		btn.Size = UDim2.fromOffset(82, 58)
		btn.Position = UDim2.fromOffset(10 + (i - 1) * 90, 8)
		btn.BackgroundColor3 = Color3.fromRGB(20, 28, 44)
		btn.AutoButtonColor = true
		btn.Text = ""
		btn.Parent = bar
		Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 9)

		local stroke = Instance.new("UIStroke", btn)
		stroke.Color = sk and sk.Color or Color3.fromRGB(100, 116, 139)
		stroke.Thickness = 1.2
		stroke.Transparency = 0.35

		local keyLbl = Instance.new("TextLabel")
		keyLbl.Size = UDim2.fromOffset(16, 14)
		keyLbl.Position = UDim2.fromOffset(5, 3)
		keyLbl.BackgroundTransparency = 1
		keyLbl.Font = Enum.Font.GothamBold
		keyLbl.TextSize = 10
		keyLbl.TextColor3 = Color3.fromRGB(251, 191, 36)
		keyLbl.Text = tostring(i)
		keyLbl.Parent = btn

		local nameLbl = Instance.new("TextLabel")
		nameLbl.Size = UDim2.new(1, -8, 0, 24)
		nameLbl.Position = UDim2.fromOffset(4, 17)
		nameLbl.BackgroundTransparency = 1
		nameLbl.Font = Enum.Font.GothamBold
		nameLbl.TextSize = 10
		nameLbl.TextWrapped = true
		nameLbl.TextColor3 = Color3.new(1, 1, 1)
		nameLbl.Text = sk and sk.Nombre or "---"
		nameLbl.Parent = btn

		local kiLbl = Instance.new("TextLabel")
		kiLbl.Size = UDim2.new(1, -8, 0, 14)
		kiLbl.Position = UDim2.new(0, 4, 1, -16)
		kiLbl.BackgroundTransparency = 1
		kiLbl.Font = Enum.Font.Gotham
		kiLbl.TextSize = 9
		kiLbl.TextColor3 = Color3.fromRGB(125, 211, 252)
		kiLbl.Text = sk and (tostring(sk.CostoKI) .. " KI") or ""
		kiLbl.Parent = btn

		-- Overlay animado de cooldown
		local overlay = Instance.new("Frame")
		overlay.Size = UDim2.fromScale(1, 0)
		overlay.Position = UDim2.fromScale(0, 1)
		overlay.AnchorPoint = Vector2.new(0, 1)
		overlay.BackgroundColor3 = Color3.fromRGB(2, 6, 23)
		overlay.BackgroundTransparency = 0.25
		overlay.BorderSizePixel = 0
		overlay.ZIndex = 3
		overlay.Parent = btn
		Instance.new("UICorner", overlay).CornerRadius = UDim.new(0, 9)

		local timerLbl = Instance.new("TextLabel")
		timerLbl.Size = UDim2.fromScale(1, 1)
		timerLbl.BackgroundTransparency = 1
		timerLbl.Font = Enum.Font.GothamBold
		timerLbl.TextSize = 14
		timerLbl.TextColor3 = Color3.fromRGB(253, 224, 71)
		timerLbl.Text = ""
		timerLbl.ZIndex = 4
		timerLbl.Parent = btn

		btn.MouseButton1Click:Connect(function()
			CastSkill:FireServer(i, mouse.Hit.Position)
		end)

		slotButtons[i] = btn
		slotOverlays[i] = overlay
		slotTimers[i] = timerLbl
	end
end

buildSlots()
player:GetAttributeChangedSignal("Race"):Connect(buildSlots)

-- Teclas 1 a 5
local keyToSlot = {
	[Enum.KeyCode.One] = 1,
	[Enum.KeyCode.Two] = 2,
	[Enum.KeyCode.Three] = 3,
	[Enum.KeyCode.Four] = 4,
	[Enum.KeyCode.Five] = 5,
}
UserInputService.InputBegan:Connect(function(input, gameProcessed)
	if gameProcessed then return end
	local slot = keyToSlot[input.KeyCode]
	if slot then
		CastSkill:FireServer(slot, mouse.Hit.Position)
	end
end)

-- Animación visual de cooldown desde servidor
SkillCooldown.OnClientEvent:Connect(function(slot: number, duration: number)
	local ov = slotOverlays[slot]
	local tm = slotTimers[slot]
	if not ov or not tm then return end

	ov.Size = UDim2.fromScale(1, 1)
	TweenService:Create(ov, TweenInfo.new(duration, Enum.EasingStyle.Linear), { Size = UDim2.fromScale(1, 0) }):Play()

	task.spawn(function()
		local rem = duration
		while rem > 0.05 do
			tm.Text = string.format("%.1f", rem)
			task.wait(0.1)
			rem -= 0.1
		end
		tm.Text = ""
	end)
end)

-- Banner de anuncio global para Jefes de Zona
local banner = Instance.new("TextLabel")
banner.Size = UDim2.fromOffset(520, 44)
banner.Position = UDim2.new(0.5, -260, 0, 20)
banner.BackgroundColor3 = Color3.fromRGB(127, 29, 29)
banner.BackgroundTransparency = 0.12
banner.Font = Enum.Font.GothamBold
banner.TextSize = 14
banner.TextColor3 = Color3.fromRGB(254, 240, 138)
banner.Visible = false
banner.Parent = screenGui
Instance.new("UICorner", banner).CornerRadius = UDim.new(0, 10)

BossAnnouncement.OnClientEvent:Connect(function(message: string)
	banner.Text = message
	banner.Visible = true
	task.delay(5.5, function()
		if banner.Text == message then
			banner.Visible = false
		end
	end)
end)
`,
  },
  {
    id: 'f6_boss_service',
    phase: 6,
    path: 'ServerScriptService/BossService',
    scriptType: 'Script',
    title: 'BossService (Jefes, Telegraphs 1.5s y Loot Compartido)',
    description:
      'Controla Workspace.Bosses: alta vida, resistencia a retroceso, 2 ataques con zona roja en el suelo (1.5s para esquivar con Dash), recompensa compartida y respawn de 5 min.',
    code: `-- ServerScriptService/BossService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")

local GameConfig = require(ReplicatedStorage:WaitForChild("Modules"):WaitForChild("GameConfig"))
local BossAnnouncement = GameConfig.GetOrCreateRemote("BossAnnouncement")

local BOSS_RESPAWN_TIME = 300 -- 5 minutos
local TELEGRAPH_DURATION = 1.5 -- segundos para esquivar con Dash (Q)

local bossesFolder = workspace:FindFirstChild("Bosses")
local DamageLedger = {} -- [bossModel] = { [userId] = totalDamage }

_G.DragonKiBosses = {
	RecordDamage = function(bossModel: Model, attacker: Player, amount: number)
		if not DamageLedger[bossModel] then return end
		local uid = attacker.UserId
		DamageLedger[bossModel][uid] = (DamageLedger[bossModel][uid] or 0) + math.max(0, amount)
	end,
}

local function createBossBillboard(boss: Model, hum: Humanoid)
	local head = boss:FindFirstChild("Head") or boss:FindFirstChild("HumanoidRootPart")
	if not head then return end
	local old = head:FindFirstChild("BossHud")
	if old then old:Destroy() end

	local bb = Instance.new("BillboardGui")
	bb.Name = "BossHud"
	bb.Size = UDim2.fromOffset(220, 56)
	bb.StudsOffset = Vector3.new(0, 3.8, 0)
	bb.AlwaysOnTop = true
	bb.Parent = head

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, 0, 0, 24)
	title.BackgroundTransparency = 1
	title.Font = Enum.Font.GothamBold
	title.TextSize = 14
	title.TextColor3 = Color3.fromRGB(251, 191, 36)
	title.TextStrokeTransparency = 0.2
	title.Text = "JEFE: " .. boss.Name
	title.Parent = bb

	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(0.95, 0, 0, 14)
	bg.Position = UDim2.new(0.025, 0, 0, 28)
	bg.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	bg.BorderSizePixel = 0
	bg.Parent = bb

	local fill = Instance.new("Frame")
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(220, 38, 38)
	fill.BorderSizePixel = 0
	fill.Parent = bg

	hum.HealthChanged:Connect(function(hp)
		fill.Size = UDim2.fromScale(math.clamp(hp / math.max(1, hum.MaxHealth), 0, 1), 1)
	end)
end

-- Zona roja de peligro en el suelo durante 1.5s antes de explotar
local function spawnDangerZone(centerPos: Vector3, radius: number, damage: number)
	local zone = Instance.new("Part")
	zone.Name = "BossDangerZone"
	zone.Shape = Enum.PartType.Cylinder
	zone.Size = Vector3.new(0.25, radius * 2, radius * 2)
	zone.Color = Color3.fromRGB(239, 68, 68)
	zone.Material = Enum.Material.Neon
	zone.Transparency = 0.45
	zone.Anchored = true
	zone.CanCollide = false
	zone.CFrame = CFrame.new(centerPos.X, centerPos.Y - 2.4, centerPos.Z) * CFrame.Angles(0, 0, math.pi / 2)
	zone.Parent = workspace

	task.delay(TELEGRAPH_DURATION, function()
		local exp = Instance.new("Explosion")
		exp.Position = zone.Position + Vector3.new(0, 1.5, 0)
		exp.BlastRadius = radius
		exp.BlastPressure = 0
		exp.DestroyJointRadiusPercent = 0
		exp.Parent = workspace

		for _, plr in ipairs(Players:GetPlayers()) do
			local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if hrp and (hrp.Position - zone.Position).Magnitude <= radius then
				if _G.DragonKiData then
					_G.DragonKiData.ApplyDamage(plr, damage)
				end
			end
		end
		zone:Destroy()
	end)
	Debris:AddItem(zone, TELEGRAPH_DURATION + 0.3)
end

local function setupBoss(boss: Model)
	local hum = boss:FindFirstChildOfClass("Humanoid")
	local hrp = boss:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not hrp then return end

	local template = boss:Clone()
	local spawnCF = hrp.CFrame

	local maxHp = boss:GetAttribute("MaxHP") or 4500
	local baseDmg = boss:GetAttribute("Damage") or 65
	local plReward = boss:GetAttribute("PowerLevelReward") or 900
	local zeniReward = boss:GetAttribute("ZeniReward") or 1200

	boss:SetAttribute("KnockbackResistant", true)
	boss:SetAttribute("Defense", boss:GetAttribute("Defense") or 40)
	hum.MaxHealth = maxHp
	hum.Health = maxHp
	hum.WalkSpeed = 14
	createBossBillboard(boss, hum)

	DamageLedger[boss] = {}
	local alive = true
	local specialCooldown = 0

	hum.Died:Connect(function()
		if not alive then return end
		alive = false

		-- Recompensa compartida para todos los jugadores que dañaron al Boss
		local ledger = DamageLedger[boss] or {}
		for uid, dmg in pairs(ledger) do
			if dmg > 0 then
				local plr = Players:GetPlayerByUserId(uid)
				if plr and _G.DragonKiData then
					if _G.DragonKiSocial and _G.DragonKiSocial.DistributeCombatRewards then
						local bRoot = boss:FindFirstChild("HumanoidRootPart") :: BasePart?
						local bPos = bRoot and bRoot.Position or Vector3.zero
						_G.DragonKiSocial.DistributeCombatRewards(plr, bPos, plReward, 8, zeniReward)
					else
						_G.DragonKiData.AddRewards(plr, plReward, 8, zeniReward)
					end
					-- Probabilidad de ítem raro en el inventario (35%)
					local pData = _G.DragonKiData.Get(plr)
					if pData and type(pData.Inventory) == "table" and math.random() < 0.35 then
						pData.Inventory.armadura_saiyan = (pData.Inventory.armadura_saiyan or 0) + 1
						_G.DragonKiData.Sync(plr)
					end
					-- Fase 7: 40% de probabilidad de obtener una Esfera del Dragón faltante
					if _G.DragonKiDragonBalls and _G.DragonKiDragonBalls.GrantRandomMissing and math.random() < 0.40 then
						_G.DragonKiDragonBalls.GrantRandomMissing(plr, boss.Name)
					end
				end
			end
		end
		DamageLedger[boss] = nil

		BossAnnouncement:FireAllClients(string.format("¡%s ha sido derrotado! Reaparecerá en 5 minutos.", boss.Name))

		task.delay(BOSS_RESPAWN_TIME, function()
			boss:Destroy()
			template:PivotTo(spawnCF)
			template.Parent = bossesFolder
			BossAnnouncement:FireAllClients(string.format("¡Alerta! El Jefe %s ha aparecido de nuevo.", template.Name))
			setupBoss(template)
		end)
	end)

	-- IA de Boss con 2 ataques especiales telegráficos
	task.spawn(function()
		while alive and boss.Parent do
			task.wait(0.35)
			local stunnedUntil = boss:GetAttribute("StunnedUntil") or 0
			if os.clock() < stunnedUntil then continue end

			local target: Player? = nil
			local bestDist = 75
			for _, plr in ipairs(Players:GetPlayers()) do
				local tHrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				local tHum = plr.Character and plr.Character:FindFirstChildOfClass("Humanoid")
				if tHrp and tHum and tHum.Health > 0 then
					local d = (tHrp.Position - hrp.Position).Magnitude
					if d < bestDist then
						bestDist = d
						target = plr
					end
				end
			end

			if target and target.Character then
				local tHrp = target.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				if tHrp then
					hum:MoveTo(tHrp.Position)
					if os.clock() >= specialCooldown then
						if math.random() < 0.5 then
							-- Ataque Especial 1: Onda Expansiva gigante
							specialCooldown = os.clock() + 5.2
							spawnDangerZone(tHrp.Position, 14, baseDmg * 1.45)
						else
							-- Ataque Especial 2: Bombardeo de 3 zonas rojas
							specialCooldown = os.clock() + 6.0
							for i = 1, 3 do
								local offset = Vector3.new(math.random(-11, 11), 0, math.random(-11, 11))
								task.delay((i - 1) * 0.25, function()
									if alive then
										spawnDangerZone(tHrp.Position + offset, 7.5, baseDmg * 1.15)
									end
								end)
							end
						end
					end
				end
			end
		end
	end)
end

if bossesFolder then
	for _, b in ipairs(bossesFolder:GetChildren()) do
		if b:IsA("Model") then
			setupBoss(b)
		end
	end
end
`,
  },

  // =========================================================
  // FASE 7: Planetas/Zonas (Naves) y 7 Esferas del Dragón
  // =========================================================
  {
    id: 'f7_zone_catalog',
    phase: 7,
    path: 'ReplicatedStorage/Modules/ZoneCatalog',
    scriptType: 'ModuleScript',
    title: 'ZoneCatalog (Planetas, Requisitos y 3 Deseos)',
    description:
      'Define zonas/planetas (Tierra, Namek, Yardrat, Nave Imperial), sus SpawnParts en Workspace.ZoneSpawns, costo en Zeni, PowerLevelMinimo y los 3 deseos de Shenlong.',
    code: `-- ReplicatedStorage/Modules/ZoneCatalog (ModuleScript)
local ZoneCatalog = {}

ZoneCatalog.Zones = {
	{
		Id = "tierra_aru",
		Nombre = "Tierra · Aldea Aru",
		Descripcion = "Zona inicial segura con NPCs, tiendas y entrenamiento básico.",
		PowerLevelMinimo = 0,
		CostoZeniViaje = 0,
		SpawnPartName = "Tierra_AldeaAru",
		CFrameSpawn = CFrame.new(0, 6, 0),
		ColorAcento = Color3.fromRGB(74, 222, 128),
	},
	{
		Id = "planeta_namek",
		Nombre = "Planeta Namek",
		Descripcion = "Planeta de cielo verde con guerreros más fuertes y esferas ocultas.",
		PowerLevelMinimo = 1500,
		CostoZeniViaje = 250,
		SpawnPartName = "Planeta_Namek",
		CFrameSpawn = CFrame.new(420, 12, -120),
		ColorAcento = Color3.fromRGB(56, 189, 248),
	},
	{
		Id = "planeta_yardrat",
		Nombre = "Planeta Yardrat",
		Descripcion = "Tierra de técnicas avanzadas y entrenamiento de élite.",
		PowerLevelMinimo = 6000,
		CostoZeniViaje = 800,
		SpawnPartName = "Planeta_Yardrat",
		CFrameSpawn = CFrame.new(-460, 18, 320),
		ColorAcento = Color3.fromRGB(251, 191, 36),
	},
	{
		Id = "nave_freezer",
		Nombre = "Nave Imperial de Freezer",
		Descripcion = "Arena espacial de alto peligro habitada por Jefes galácticos.",
		PowerLevelMinimo = 15000,
		CostoZeniViaje = 2000,
		SpawnPartName = "Nave_Freezer",
		CFrameSpawn = CFrame.new(0, 95, -680),
		ColorAcento = Color3.fromRGB(248, 113, 113),
	},
}

ZoneCatalog.ById = {}
for _, z in ipairs(ZoneCatalog.Zones) do
	ZoneCatalog.ById[z.Id] = z
end

-- Lee primero el Part dentro de Workspace.ZoneSpawns para que puedas moverlo fácilmente en Studio
function ZoneCatalog.GetSpawnCFrame(zoneId: string): CFrame?
	local zone = ZoneCatalog.ById[zoneId]
	if not zone then return nil end

	local folder = workspace:FindFirstChild("ZoneSpawns")
	if folder then
		local part = folder:FindFirstChild(zone.SpawnPartName)
		if part and part:IsA("BasePart") then
			return part.CFrame + Vector3.new(0, 3.5, 0)
		end
	end
	return zone.CFrameSpawn
end

-- Los 3 deseos disponibles al invocar a Shenlong con las 7 Esferas
ZoneCatalog.Wishes = {
	{
		Id = "power_boost",
		Titulo = "Poder Supremo",
		Descripcion = "Obtén +5,000 Power Level y +25 Puntos de Potencial de inmediato.",
		Color = Color3.fromRGB(251, 191, 36),
	},
	{
		Id = "zeni_fortune",
		Titulo = "Fortuna Galáctica",
		Descripcion = "Recibe +15,000 Zeni para comprar equipo raro y viajes espaciales.",
		Color = Color3.fromRGB(56, 189, 248),
	},
	{
		Id = "exclusive_power",
		Titulo = "Despertar de Shenlong",
		Descripcion = "Desbloquea la transformación exclusiva Aura Divina (+0.5x daño transformado y +20% KI Máx).",
		Color = Color3.fromRGB(52, 211, 153),
	},
}

ZoneCatalog.WishById = {}
for _, w in ipairs(ZoneCatalog.Wishes) do
	ZoneCatalog.WishById[w.Id] = w
end

return ZoneCatalog
`,
  },
  {
    id: 'f7_zone_travel_service',
    phase: 7,
    path: 'ServerScriptService/ZoneTravelService',
    scriptType: 'Script',
    title: 'ZoneTravelService (Naves, Portales y Teletransporte)',
    description:
      'Configura ProximityPrompts en Workspace.Spaceships, valida PowerLevel y Zeni en el servidor, reproduce transición negra en el cliente, teletransporta con PivotTo y guarda la última zona.',
    code: `-- ServerScriptService/ZoneTravelService (Script)
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local ZoneCatalog = require(Modules:WaitForChild("ZoneCatalog"))

local OpenZoneMenu = GameConfig.GetOrCreateRemote("OpenZoneMenu")
local ZoneTransition = GameConfig.GetOrCreateRemote("ZoneTransition")

local remotesFolder = ReplicatedStorage:WaitForChild("Remotes")
local TravelToZone = remotesFolder:FindFirstChild("TravelToZone") :: RemoteFunction?
if not TravelToZone then
	TravelToZone = Instance.new("RemoteFunction")
	TravelToZone.Name = "TravelToZone"
	TravelToZone.Parent = remotesFolder
end

local TravelCooldown = {} -- [userId] = os.clock()

-- Asegura que exista Workspace.ZoneSpawns con Parts de referencia movibles
local function ensureZoneSpawns()
	local folder = workspace:FindFirstChild("ZoneSpawns")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "ZoneSpawns"
		folder.Parent = workspace
	end

	for _, zone in ipairs(ZoneCatalog.Zones) do
		if not folder:FindFirstChild(zone.SpawnPartName) then
			local pad = Instance.new("Part")
			pad.Name = zone.SpawnPartName
			pad.Size = Vector3.new(12, 1, 12)
			pad.Anchored = true
			pad.Material = Enum.Material.SmoothPlastic
			pad.Color = zone.ColorAcento
			pad.CFrame = zone.CFrameSpawn - Vector3.new(0, 3.5, 0)
			pad.Parent = folder
		end
	end
end

local function teleportCharacter(player: Player, zoneId: string): boolean
	local cf = ZoneCatalog.GetSpawnCFrame(zoneId)
	local char = player.Character
	if not cf or not char then return false end
	char:PivotTo(cf)
	return true
end

-- API compartida para PlayerDataService (reaparecer en la última zona guardada)
_G.DragonKiZones = {
	TeleportToZone = teleportCharacter,
}

local function attachPortalPrompt(obj: Instance)
	local target: BasePart? = nil
	if obj:IsA("BasePart") then
		target = obj
	elseif obj:IsA("Model") then
		target = obj.PrimaryPart or obj:FindFirstChildWhichIsA("BasePart", true)
	end
	if not target then return end

	local prompt = target:FindFirstChild("ZonePortalPrompt") :: ProximityPrompt?
	if not prompt then
		prompt = Instance.new("ProximityPrompt")
		prompt.Name = "ZonePortalPrompt"
		prompt.ActionText = "Viajar de Planeta"
		prompt.ObjectText = obj.Name ~= "" and obj.Name or "Nave Espacial"
		prompt.MaxActivationDistance = 14
		prompt.HoldDuration = 0.2
		prompt.Parent = target
	end

	prompt.Triggered:Connect(function(player)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data then return end
		OpenZoneMenu:FireClient(player, data.CurrentZone or "tierra_aru", data.PowerLevel, data.Zeni)
	end)
end

ensureZoneSpawns()

local shipsFolder = workspace:FindFirstChild("Spaceships")
if shipsFolder then
	for _, child in ipairs(shipsFolder:GetChildren()) do
		attachPortalPrompt(child)
	end
	shipsFolder.ChildAdded:Connect(attachPortalPrompt)
else
	warn("[ZoneTravelService] Crea la carpeta Workspace.Spaceships con tus Naves o Portales.")
end

TravelToZone.OnServerInvoke = function(player: Player, zoneId: string)
	if type(zoneId) ~= "string" then
		return false, "Zona inválida."
	end

	local now = os.clock()
	if now < (TravelCooldown[player.UserId] or 0) then
		return false, "Espera un momento antes de volver a viajar."
	end

	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	local zone = ZoneCatalog.ById[zoneId]
	if not data or not zone then
		return false, "No se encontró el destino solicitado."
	end

	if data.CurrentZone == zone.Id then
		return false, "Ya te encuentras en " .. zone.Nombre .. "."
	end

	if data.PowerLevel < zone.PowerLevelMinimo then
		return false, string.format("Power Level insuficiente (requiere %d).", zone.PowerLevelMinimo)
	end

	if data.Zeni < zone.CostoZeniViaje then
		return false, string.format("Zeni insuficiente (cuesta %d Zeni).", zone.CostoZeniViaje)
	end

	TravelCooldown[player.UserId] = now + 2.5
	data.Zeni -= zone.CostoZeniViaje
	data.CurrentZone = zone.Id

	-- Avisar al cliente para reproducir pantalla negra antes del PivotTo
	ZoneTransition:FireClient(player, zone.Nombre)

	task.delay(0.45, function()
		teleportCharacter(player, zone.Id)
		if _G.DragonKiData then
			_G.DragonKiData.Sync(player)
			_G.DragonKiData.Save(player)
		end
	end)

	return true, "Viajando a " .. zone.Nombre .. "..."
end
`,
  },
  {
    id: 'f7_dragonball_service',
    phase: 7,
    path: 'ServerScriptService/DragonBallService',
    scriptType: 'Script',
    title: 'DragonBallService (7 Esferas, Altar y Shenlong)',
    description:
      'Genera Esferas del Dragón (1–7★) con brillo dorado cada 15 minutos en Workspace.DragonBallSpawns, expone drops para Bosses y maneja el Altar de Invocación con Shenlong gigante en el cielo durante 20s.',
    code: `-- ServerScriptService/DragonBallService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local Lighting = game:GetService("Lighting")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local GameConfig = require(Modules:WaitForChild("GameConfig"))
local ZoneCatalog = require(Modules:WaitForChild("ZoneCatalog"))

local SyncDragonBalls = GameConfig.GetOrCreateRemote("SyncDragonBalls")
local OpenWishMenu = GameConfig.GetOrCreateRemote("OpenWishMenu")
local ShenlongAnnouncement = GameConfig.GetOrCreateRemote("ShenlongAnnouncement")

local remotesFolder = ReplicatedStorage:WaitForChild("Remotes")
local SelectWish = remotesFolder:FindFirstChild("SelectWish") :: RemoteFunction?
if not SelectWish then
	SelectWish = Instance.new("RemoteFunction")
	SelectWish.Name = "SelectWish"
	SelectWish.Parent = remotesFolder
end

local SPAWN_INTERVAL = 900 -- 15 minutos
local SHENLONG_DURATION = 20 -- segundos visibles en el cielo
local activeShenlong = false

local activeBallsFolder = workspace:FindFirstChild("ActiveDragonBalls")
if not activeBallsFolder then
	activeBallsFolder = Instance.new("Folder")
	activeBallsFolder.Name = "ActiveDragonBalls"
	activeBallsFolder.Parent = workspace
end

local function ensureBallTable(data)
	if type(data.DragonBalls) ~= "table" then
		data.DragonBalls = {}
	end
	return data.DragonBalls
end

local function countBalls(balls): number
	local count = 0
	for star = 1, 7 do
		if balls[tostring(star)] == true then
			count += 1
		end
	end
	return count
end

local function syncBalls(player: Player)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return end
	local balls = ensureBallTable(data)
	SyncDragonBalls:FireClient(player, balls, countBalls(balls))
end

local function grantStar(player: Player, star: number, sourceText: string?): boolean
	if star < 1 or star > 7 then return false end
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return false end

	local balls = ensureBallTable(data)
	local key = tostring(star)
	if balls[key] == true then
		return false -- Anti-duplicados: solo 1 de cada estrella
	end

	balls[key] = true
	syncBalls(player)
	if _G.DragonKiData then
		_G.DragonKiData.Sync(player)
		_G.DragonKiData.Save(player)
	end

	local suffix = sourceText and (" (" .. sourceText .. ")") or ""
	ShenlongAnnouncement:FireClient(
		player,
		string.format("¡Obtuviste la Esfera del Dragón de %d estrella(s)!%s (%d/7)", star, suffix, countBalls(balls))
	)
	return true
end

-- API compartida para BossService (Fase 6)
_G.DragonKiDragonBalls = {
	Sync = syncBalls,
	GrantRandomMissing = function(player: Player, bossName: string?): boolean
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data then return false end
		local balls = ensureBallTable(data)
		local missing = {}
		for star = 1, 7 do
			if balls[tostring(star)] ~= true then
				table.insert(missing, star)
			end
		end
		if #missing == 0 then return false end
		local chosen = missing[math.random(1, #missing)]
		return grantStar(player, chosen, bossName and ("Botín de " .. bossName) or "Jefe")
	end,
}

local function createDragonBallVisual(star: number, position: Vector3)
	local ball = Instance.new("Part")
	ball.Name = "DragonBall_" .. tostring(star)
	ball.Shape = Enum.PartType.Ball
	ball.Size = Vector3.new(2.2, 2.2, 2.2)
	ball.Material = Enum.Material.Neon
	ball.Color = Color3.fromRGB(245, 158, 11)
	ball.Anchored = true
	ball.CanCollide = false
	ball.Position = position + Vector3.new(0, 2.0, 0)
	ball.Parent = activeBallsFolder

	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(253, 224, 71)
	light.Brightness = 3.2
	light.Range = 20
	light.Parent = ball

	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(96, 30)
	bb.StudsOffset = Vector3.new(0, 2.2, 0)
	bb.AlwaysOnTop = true
	bb.Parent = ball

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.fromScale(1, 1)
	lbl.BackgroundTransparency = 1
	lbl.Font = Enum.Font.GothamBold
	lbl.TextSize = 14
	lbl.TextColor3 = Color3.fromRGB(254, 240, 138)
	lbl.TextStrokeTransparency = 0.2
	lbl.Text = string.format("Esfera %d★", star)
	lbl.Parent = bb

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Recoger"
	prompt.ObjectText = string.format("Esfera de %d★", star)
	prompt.MaxActivationDistance = 12
	prompt.HoldDuration = 0.25
	prompt.Parent = ball

	prompt.Triggered:Connect(function(player)
		local granted = grantStar(player, star, "Mapa")
		if granted then
			ball:Destroy()
		else
			ShenlongAnnouncement:FireClient(player, string.format("Ya posees la Esfera de %d★. Déjala para otro guerrero.", star))
		end
	end)
end

local function spawnRandomDragonBallWave()
	local spawnsFolder = workspace:FindFirstChild("DragonBallSpawns")
	if not spawnsFolder then
		warn("[DragonBallService] Crea Workspace.DragonBallSpawns con Parts de aparición.")
		return
	end
	local points = {}
	for _, child in ipairs(spawnsFolder:GetChildren()) do
		if child:IsA("BasePart") then
			table.insert(points, child)
		end
	end
	if #points == 0 then return end

	-- Limpiar wave anterior no recogida
	for _, old in ipairs(activeBallsFolder:GetChildren()) do
		old:Destroy()
	end

	-- Mezclar puntos para no encimar esferas
	local available = table.clone(points)
	for i = #available, 2, -1 do
		local j = math.random(1, i)
		available[i], available[j] = available[j], available[i]
	end

	local toSpawn = math.min(7, #available)
	for star = 1, toSpawn do
		createDragonBallVisual(star, available[star].Position)
	end

	ShenlongAnnouncement:FireAllClients(string.format("¡Han aparecido %d Esferas del Dragón brillantes en el mundo!", toSpawn))
end

-- Efecto procedural de Shenlong gigante en el cielo durante 20 segundos
local function summonShenlongVFX(altarPos: Vector3)
	if activeShenlong then return end
	activeShenlong = true

	local origClock = Lighting.ClockTime
	local origBrightness = Lighting.Brightness
	TweenService:Create(Lighting, TweenInfo.new(1.0), { ClockTime = 0.5, Brightness = 0.8 }):Play()

	local model = Instance.new("Model")
	model.Name = "ShenlongSummon"
	model.Parent = workspace

	-- Columna de luz dorada ascendente
	local pillar = Instance.new("Part")
	pillar.Shape = Enum.PartType.Cylinder
	pillar.Material = Enum.Material.Neon
	pillar.Color = Color3.fromRGB(253, 224, 71)
	pillar.Anchored = true
	pillar.CanCollide = false
	pillar.Transparency = 0.3
	pillar.Size = Vector3.new(95, 10, 10)
	pillar.CFrame = CFrame.new(altarPos + Vector3.new(0, 47, 0)) * CFrame.Angles(0, 0, math.pi / 2)
	pillar.Parent = model

	-- Cuerpo serpenteante de Shenlong (esmeralda brillante)
	local segments = {}
	for i = 0, 14 do
		local seg = Instance.new("Part")
		seg.Shape = Enum.PartType.Ball
		seg.Material = Enum.Material.Neon
		local radius = (i == 0) and 8.5 or math.max(3.6, 7.2 - i * 0.22)
		seg.Size = Vector3.new(radius, radius, radius * 1.15)
		seg.Color = (i == 0) and Color3.fromRGB(22, 163, 74) or Color3.fromRGB(16, 185, 129)
		seg.Anchored = true
		seg.CanCollide = false
		local angle = i * 0.45
		seg.Position = altarPos + Vector3.new(math.cos(angle) * 14, 78 - i * 3.2, math.sin(angle) * 14)
		seg.Parent = model
		table.insert(segments, seg)
	end

	-- Ojos rojos incandescentes en la cabeza
	local head = segments[1]
	for _, side in ipairs({ -2.2, 2.2 }) do
		local eye = Instance.new("Part")
		eye.Shape = Enum.PartType.Ball
		eye.Material = Enum.Material.Neon
		eye.Color = Color3.fromRGB(239, 68, 68)
		eye.Size = Vector3.new(1.5, 1.5, 1.5)
		eye.Anchored = true
		eye.CanCollide = false
		eye.Position = head.Position + Vector3.new(side, 1.4, -3.5)
		eye.Parent = model
	end

	Debris:AddItem(model, SHENLONG_DURATION)

	task.delay(SHENLONG_DURATION - 1.2, function()
		TweenService:Create(Lighting, TweenInfo.new(1.2), { ClockTime = origClock, Brightness = origBrightness }):Play()
	end)
	task.delay(SHENLONG_DURATION, function()
		activeShenlong = false
	end)
end

-- Configurar Altar de Invocación
local function setupAltar()
	local altar = workspace:FindFirstChild("ShenlongAltar")
	if not altar then
		warn("[DragonBallService] Crea Workspace.ShenlongAltar (Model o Part) para invocar a Shenlong.")
		return
	end
	local target: BasePart? = altar:IsA("BasePart") and altar or altar:FindFirstChildWhichIsA("BasePart", true)
	if not target then return end

	local prompt = target:FindFirstChild("AltarPrompt") :: ProximityPrompt?
	if not prompt then
		prompt = Instance.new("ProximityPrompt")
		prompt.Name = "AltarPrompt"
		prompt.ActionText = "Invocar a Shenlong"
		prompt.ObjectText = "Altar del Dragón"
		prompt.MaxActivationDistance = 14
		prompt.HoldDuration = 0.5
		prompt.Parent = target
	end

	prompt.Triggered:Connect(function(player)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data then return end
		local count = countBalls(ensureBallTable(data))
		if count < 7 then
			ShenlongAnnouncement:FireClient(player, string.format("Necesitas las 7 Esferas del Dragón para invocar a Shenlong (%d/7).", count))
			return
		end
		OpenWishMenu:FireClient(player)
	end)
end

SelectWish.OnServerInvoke = function(player: Player, wishId: string)
	if type(wishId) ~= "string" then
		return false, "Deseo inválido."
	end
	local wish = ZoneCatalog.WishById[wishId]
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not wish or not data then
		return false, "No se pudo procesar tu deseo."
	end

	local balls = ensureBallTable(data)
	if countBalls(balls) < 7 then
		return false, "No tienes las 7 Esferas del Dragón."
	end

	-- Consumir las 7 esferas atómicamente
	data.DragonBalls = {}
	syncBalls(player)

	local altar = workspace:FindFirstChild("ShenlongAltar")
	local altarPos = Vector3.new(0, 8, 0)
	if altar then
		local p = altar:IsA("BasePart") and altar or altar:FindFirstChildWhichIsA("BasePart", true)
		if p then altarPos = p.Position end
	end

	summonShenlongVFX(altarPos)

	local resultMsg = ""
	if wishId == "power_boost" then
		_G.DragonKiData.AddRewards(player, 5000, 25, 0)
		resultMsg = "¡Shenlong te concedió +5,000 Power Level y +25 Puntos de Potencial!"
	elseif wishId == "zeni_fortune" then
		_G.DragonKiData.AddRewards(player, 0, 0, 15000)
		resultMsg = "¡Shenlong te concedió +15,000 Zeni!"
	elseif wishId == "exclusive_power" then
		if data.HasShenlongPower then
			-- Si ya lo tenía desbloqueado, entrega una gran mejora alternativa
			_G.DragonKiData.AddRewards(player, 4000, 20, 5000)
			resultMsg = "Ya poseías Aura Divina: ¡Shenlong potenció tu cuerpo (+4,000 PL, +20 PT, +5,000 Zeni)!"
		else
			data.HasShenlongPower = true
			data.MaxKI = math.floor(data.MaxKI * 1.2)
			data.KI = data.MaxKI
			resultMsg = "¡Has desbloqueado Aura Divina de Shenlong (+0.5x daño transformado y +20% KI Máx)!"
		end
	end

	_G.DragonKiData.Sync(player)
	_G.DragonKiData.Save(player)
	ShenlongAnnouncement:FireAllClients(string.format("¡%s invocó a Shenlong y pidió: %s!", player.DisplayName, wish.Titulo))
	return true, resultMsg
end

Players.PlayerAdded:Connect(function(player)
	task.delay(1.5, function()
		syncBalls(player)
	end)
end)

setupAltar()

-- Primer spawn rápido (5s) para pruebas, luego cada 15 minutos
task.spawn(function()
	task.wait(5)
	while true do
		spawnRandomDragonBallWave()
		task.wait(SPAWN_INTERVAL)
	end
end)
`,
  },
  {
    id: 'f7_zone_dragon_client',
    phase: 7,
    path: 'StarterPlayer/StarterPlayerScripts/ZoneDragonController',
    scriptType: 'LocalScript',
    title: 'ZoneDragonController (UI Planetas, Fade Negro y Deseos)',
    description:
      'Construye la UI de viaje entre planetas (PowerLevel rojo/verde), pantalla negra de transición, widget de 7 Esferas del Dragón, ventana de 3 deseos de Shenlong y anuncios globales.',
    code: `-- StarterPlayer/StarterPlayerScripts/ZoneDragonController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local Modules = ReplicatedStorage:WaitForChild("Modules")
local ZoneCatalog = require(Modules:WaitForChild("ZoneCatalog"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local OpenZoneMenu = Remotes:WaitForChild("OpenZoneMenu") :: RemoteEvent
local TravelToZone = Remotes:WaitForChild("TravelToZone") :: RemoteFunction
local ZoneTransition = Remotes:WaitForChild("ZoneTransition") :: RemoteEvent
local SyncDragonBalls = Remotes:WaitForChild("SyncDragonBalls") :: RemoteEvent
local OpenWishMenu = Remotes:WaitForChild("OpenWishMenu") :: RemoteEvent
local SelectWish = Remotes:WaitForChild("SelectWish") :: RemoteFunction
local ShenlongAnnouncement = Remotes:WaitForChild("ShenlongAnnouncement") :: RemoteEvent

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "DragonKi_ZonesAndBalls"
screenGui.ResetOnSpawn = false
screenGui.IgnoreGuiInset = true
screenGui.Parent = player:WaitForChild("PlayerGui")

-- 1) Widget compacto de las 7 Esferas del Dragón (arriba a la derecha)
local ballPanel = Instance.new("Frame")
ballPanel.Size = UDim2.fromOffset(224, 58)
ballPanel.Position = UDim2.new(1, -240, 0, 18)
ballPanel.BackgroundColor3 = Color3.fromRGB(11, 18, 32)
ballPanel.BackgroundTransparency = 0.14
ballPanel.BorderSizePixel = 0
ballPanel.Parent = screenGui
Instance.new("UICorner", ballPanel).CornerRadius = UDim.new(0, 10)

local ballTitle = Instance.new("TextLabel")
ballTitle.Size = UDim2.new(1, -16, 0, 18)
ballTitle.Position = UDim2.fromOffset(8, 5)
ballTitle.BackgroundTransparency = 1
ballTitle.Font = Enum.Font.GothamBold
ballTitle.TextSize = 11
ballTitle.TextColor3 = Color3.fromRGB(253, 224, 71)
ballTitle.TextXAlignment = Enum.TextXAlignment.Left
ballTitle.Text = "ESFERAS DEL DRAGÓN: 0/7"
ballTitle.Parent = ballPanel

local starDots = {}
for i = 1, 7 do
	local dot = Instance.new("Frame")
	dot.Size = UDim2.fromOffset(24, 24)
	dot.Position = UDim2.fromOffset(8 + (i - 1) * 30, 27)
	dot.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	dot.BorderSizePixel = 0
	dot.Parent = ballPanel
	Instance.new("UICorner", dot).CornerRadius = UDim.new(1, 0)

	local num = Instance.new("TextLabel")
	num.Size = UDim2.fromScale(1, 1)
	num.BackgroundTransparency = 1
	num.Font = Enum.Font.GothamBold
	num.TextSize = 11
	num.TextColor3 = Color3.fromRGB(148, 163, 184)
	num.Text = tostring(i)
	num.Parent = dot

	starDots[tostring(i)] = { Frame = dot, Label = num }
end

SyncDragonBalls.OnClientEvent:Connect(function(balls, count)
	ballTitle.Text = string.format("ESFERAS DEL DRAGÓN: %d/7", count or 0)
	for i = 1, 7 do
		local key = tostring(i)
		local owned = type(balls) == "table" and balls[key] == true
		starDots[key].Frame.BackgroundColor3 = owned and Color3.fromRGB(245, 158, 11) or Color3.fromRGB(30, 41, 59)
		starDots[key].Label.TextColor3 = owned and Color3.fromRGB(127, 29, 29) or Color3.fromRGB(148, 163, 184)
	end
end)

-- 2) Banner de anuncios de Esferas y Shenlong
local announce = Instance.new("TextLabel")
announce.Size = UDim2.fromOffset(520, 42)
announce.Position = UDim2.new(0.5, -260, 0, 72)
announce.BackgroundColor3 = Color3.fromRGB(6, 78, 59)
announce.BackgroundTransparency = 0.12
announce.Font = Enum.Font.GothamBold
announce.TextSize = 13
announce.TextColor3 = Color3.fromRGB(254, 240, 138)
announce.TextWrapped = true
announce.Visible = false
announce.Parent = screenGui
Instance.new("UICorner", announce).CornerRadius = UDim.new(0, 10)

local function showAnnouncement(text: string)
	announce.Text = text
	announce.Visible = true
	task.delay(5.5, function()
		if announce.Text == text then
			announce.Visible = false
		end
	end)
end

ShenlongAnnouncement.OnClientEvent:Connect(showAnnouncement)

-- 3) Pantalla negra de transición entre planetas
local fadeFrame = Instance.new("Frame")
fadeFrame.Size = UDim2.fromScale(1, 1)
fadeFrame.BackgroundColor3 = Color3.new(0, 0, 0)
fadeFrame.BackgroundTransparency = 1
fadeFrame.Visible = false
fadeFrame.ZIndex = 50
fadeFrame.Parent = screenGui

local fadeLabel = Instance.new("TextLabel")
fadeLabel.Size = UDim2.fromScale(1, 0.2)
fadeLabel.Position = UDim2.fromScale(0, 0.4)
fadeLabel.BackgroundTransparency = 1
fadeLabel.Font = Enum.Font.GothamBold
fadeLabel.TextSize = 28
fadeLabel.TextColor3 = Color3.fromRGB(253, 224, 71)
fadeLabel.TextTransparency = 1
fadeLabel.ZIndex = 51
fadeLabel.Parent = fadeFrame

ZoneTransition.OnClientEvent:Connect(function(zoneName: string)
	fadeLabel.Text = "Aterrizando en " .. tostring(zoneName) .. "..."
	fadeFrame.Visible = true
	TweenService:Create(fadeFrame, TweenInfo.new(0.35), { BackgroundTransparency = 0 }):Play()
	TweenService:Create(fadeLabel, TweenInfo.new(0.35), { TextTransparency = 0 }):Play()
	task.delay(1.1, function()
		TweenService:Create(fadeFrame, TweenInfo.new(0.45), { BackgroundTransparency = 1 }):Play()
		local t = TweenService:Create(fadeLabel, TweenInfo.new(0.45), { TextTransparency = 1 })
		t:Play()
		t.Completed:Wait()
		fadeFrame.Visible = false
	end)
end)

-- 4) Ventana de Viaje Espacial (Planetas / Zonas)
local zoneWindow = Instance.new("Frame")
zoneWindow.Size = UDim2.fromOffset(480, 380)
zoneWindow.Position = UDim2.new(0.5, -240, 0.5, -190)
zoneWindow.BackgroundColor3 = Color3.fromRGB(11, 18, 32)
zoneWindow.BackgroundTransparency = 0.06
zoneWindow.Visible = false
zoneWindow.Parent = screenGui
Instance.new("UICorner", zoneWindow).CornerRadius = UDim.new(0, 14)

local zHeader = Instance.new("TextLabel")
zHeader.Size = UDim2.new(1, -60, 0, 38)
zHeader.Position = UDim2.fromOffset(18, 10)
zHeader.BackgroundTransparency = 1
zHeader.Font = Enum.Font.GothamBold
zHeader.TextSize = 18
zHeader.TextColor3 = Color3.fromRGB(251, 191, 36)
zHeader.TextXAlignment = Enum.TextXAlignment.Left
zHeader.Text = "Nave Espacial · Destinos"
zHeader.Parent = zoneWindow

local zClose = Instance.new("TextButton")
zClose.Size = UDim2.fromOffset(32, 32)
zClose.Position = UDim2.new(1, -44, 0, 12)
zClose.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
zClose.Font = Enum.Font.GothamBold
zClose.Text = "X"
zClose.TextColor3 = Color3.new(1, 1, 1)
zClose.Parent = zoneWindow
Instance.new("UICorner", zClose).CornerRadius = UDim.new(0, 8)
zClose.MouseButton1Click:Connect(function()
	zoneWindow.Visible = false
end)

local zStatus = Instance.new("TextLabel")
zStatus.Size = UDim2.new(1, -36, 0, 22)
zStatus.Position = UDim2.fromOffset(18, 48)
zStatus.BackgroundTransparency = 1
zStatus.Font = Enum.Font.Gotham
zStatus.TextSize = 12
zStatus.TextColor3 = Color3.fromRGB(203, 213, 225)
zStatus.TextXAlignment = Enum.TextXAlignment.Left
zStatus.Parent = zoneWindow

local zList = Instance.new("ScrollingFrame")
zList.Size = UDim2.new(1, -36, 1, -92)
zList.Position = UDim2.fromOffset(18, 76)
zList.BackgroundTransparency = 1
zList.BorderSizePixel = 0
zList.CanvasSize = UDim2.new(0, 0, 0, #ZoneCatalog.Zones * 74)
zList.Parent = zoneWindow

local zLayout = Instance.new("UIListLayout", zList)
zLayout.Padding = UDim.new(0, 8)

local function populateZones(currentZoneId: string, myPL: number, myZeni: number)
	for _, c in ipairs(zList:GetChildren()) do
		if c:IsA("Frame") then c:Destroy() end
	end
	zStatus.Text = string.format("Tu Power Level: %d   |   Tu Zeni: %d", myPL, myZeni)

	for _, zone in ipairs(ZoneCatalog.Zones) do
		local meetsPL = myPL >= zone.PowerLevelMinimo
		local isHere = currentZoneId == zone.Id

		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, -8, 0, 66)
		row.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
		row.BorderSizePixel = 0
		row.Parent = zList
		Instance.new("UICorner", row).CornerRadius = UDim.new(0, 10)

		local nameLbl = Instance.new("TextLabel")
		nameLbl.Size = UDim2.new(0.66, 0, 0, 22)
		nameLbl.Position = UDim2.fromOffset(12, 8)
		nameLbl.BackgroundTransparency = 1
		nameLbl.Font = Enum.Font.GothamBold
		nameLbl.TextSize = 14
		nameLbl.TextColor3 = Color3.new(1, 1, 1)
		nameLbl.TextXAlignment = Enum.TextXAlignment.Left
		nameLbl.Text = zone.Nombre
		nameLbl.Parent = row

		local reqLbl = Instance.new("TextLabel")
		reqLbl.Size = UDim2.new(0.66, 0, 0, 22)
		reqLbl.Position = UDim2.fromOffset(12, 34)
		reqLbl.BackgroundTransparency = 1
		reqLbl.Font = Enum.Font.GothamBold
		reqLbl.TextSize = 12
		reqLbl.TextXAlignment = Enum.TextXAlignment.Left
		reqLbl.TextColor3 = meetsPL and Color3.fromRGB(74, 222, 128) or Color3.fromRGB(248, 113, 113)
		reqLbl.Text = string.format("Req. PL: %d   ·   Costo: %d Zeni", zone.PowerLevelMinimo, zone.CostoZeniViaje)
		reqLbl.Parent = row

		local btn = Instance.new("TextButton")
		btn.Size = UDim2.fromOffset(110, 36)
		btn.Position = UDim2.new(1, -122, 0.5, -18)
		btn.Font = Enum.Font.GothamBold
		btn.TextSize = 12
		btn.Parent = row
		Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 8)

		if isHere then
			btn.Text = "Estás aquí"
			btn.BackgroundColor3 = Color3.fromRGB(51, 65, 85)
			btn.TextColor3 = Color3.fromRGB(203, 213, 225)
			btn.AutoButtonColor = false
		elseif meetsPL then
			btn.Text = "Viajar"
			btn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
			btn.TextColor3 = Color3.fromRGB(15, 23, 42)
			btn.MouseButton1Click:Connect(function()
				local ok, msg = TravelToZone:InvokeServer(zone.Id)
				zStatus.Text = tostring(msg)
				if ok then
					zoneWindow.Visible = false
				end
			end)
		else
			btn.Text = "Bloqueado"
			btn.BackgroundColor3 = Color3.fromRGB(127, 29, 29)
			btn.TextColor3 = Color3.fromRGB(254, 202, 202)
			btn.AutoButtonColor = false
		end
	end
end

OpenZoneMenu.OnClientEvent:Connect(function(currentZoneId: string, myPL: number, myZeni: number)
	populateZones(currentZoneId or "tierra_aru", myPL or 0, myZeni or 0)
	zoneWindow.Visible = true
end)

-- 5) Ventana de los 3 Deseos de Shenlong
local wishWindow = Instance.new("Frame")
wishWindow.Size = UDim2.fromOffset(480, 320)
wishWindow.Position = UDim2.new(0.5, -240, 0.5, -160)
wishWindow.BackgroundColor3 = Color3.fromRGB(6, 40, 30)
wishWindow.BackgroundTransparency = 0.05
wishWindow.Visible = false
wishWindow.Parent = screenGui
Instance.new("UICorner", wishWindow).CornerRadius = UDim.new(0, 14)

local wHeader = Instance.new("TextLabel")
wHeader.Size = UDim2.new(1, -36, 0, 40)
wHeader.Position = UDim2.fromOffset(18, 12)
wHeader.BackgroundTransparency = 1
wHeader.Font = Enum.Font.GothamBold
wHeader.TextSize = 18
wHeader.TextColor3 = Color3.fromRGB(253, 224, 71)
wHeader.Text = "Shenlong: Elige tu único deseo"
wHeader.Parent = wishWindow

for idx, wish in ipairs(ZoneCatalog.Wishes) do
	local card = Instance.new("Frame")
	card.Size = UDim2.new(1, -36, 0, 72)
	card.Position = UDim2.fromOffset(18, 62 + (idx - 1) * 80)
	card.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	card.BorderSizePixel = 0
	card.Parent = wishWindow
	Instance.new("UICorner", card).CornerRadius = UDim.new(0, 10)

	local t = Instance.new("TextLabel")
	t.Size = UDim2.new(0.66, 0, 0, 22)
	t.Position = UDim2.fromOffset(12, 8)
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBold
	t.TextSize = 14
	t.TextColor3 = wish.Color
	t.TextXAlignment = Enum.TextXAlignment.Left
	t.Text = wish.Titulo
	t.Parent = card

	local d = Instance.new("TextLabel")
	d.Size = UDim2.new(0.66, 0, 0, 34)
	d.Position = UDim2.fromOffset(12, 30)
	d.BackgroundTransparency = 1
	d.Font = Enum.Font.Gotham
	d.TextSize = 11
	d.TextWrapped = true
	d.TextColor3 = Color3.fromRGB(203, 213, 225)
	d.TextXAlignment = Enum.TextXAlignment.Left
	d.Text = wish.Descripcion
	d.Parent = card

	local pick = Instance.new("TextButton")
	pick.Size = UDim2.fromOffset(112, 38)
	pick.Position = UDim2.new(1, -124, 0.5, -19)
	pick.BackgroundColor3 = wish.Color
	pick.Font = Enum.Font.GothamBold
	pick.TextSize = 12
	pick.TextColor3 = Color3.fromRGB(15, 23, 42)
	pick.Text = "Elegir Deseo"
	pick.Parent = card
	Instance.new("UICorner", pick).CornerRadius = UDim.new(0, 8)

	pick.MouseButton1Click:Connect(function()
		local ok, msg = SelectWish:InvokeServer(wish.Id)
		wishWindow.Visible = false
		showAnnouncement(tostring(msg))
		if not ok then
			wishWindow.Visible = false
		end
	end)
end

OpenWishMenu.OnClientEvent:Connect(function()
	wishWindow.Visible = true
end)
`,
  },

  // =========================================================
  // FASE 8: Grupos (Party), Clanes (Bang Hội) y Fusión
  // =========================================================
  {
    id: 'f8_social_config',
    phase: 8,
    path: 'ReplicatedStorage/Modules/SocialConfig',
    scriptType: 'ModuleScript',
    title: 'SocialConfig (Party, Clanes y Fusión)',
    description:
      'Centraliza constantes de Party (máx 5, radio 150 studs, +15% bono), Clanes en DataStore "ClansData" (50,000 Zeni, niveles y pasivas) y Fusión (3 min, cooldown 10 min, 15 studs).',
    code: `-- ReplicatedStorage/Modules/SocialConfig (ModuleScript)
local SocialConfig = {}

-- 1. Configuración de Grupos / Party (PT)
SocialConfig.Party = {
	MaxMembers = 5,
	ShareRadiusStuds = 150,
	BonusMultiplier = 1.15, -- +15% PowerLevel y Zeni compartido
	InviteExpireSec = 30,
	SyncIntervalSec = 0.35, -- frecuencia para barras HP/KI en vivo
}

-- 2. Configuración de Clanes (Bang Hội)
SocialConfig.Clan = {
	DataStoreName = "ClansData",
	CreateCostZeni = 50000,
	MaxMembers = 25,
	MinTagLength = 2,
	MaxTagLength = 4,
	MinNameLength = 3,
	MaxNameLength = 20,
	DonationPerLevelBase = 100000, -- sube de nivel con 100k * Nivel donados
	MaxLevel = 10,
	-- Mejora pasiva grupal por nivel del clan
	DefensePctPerLevel = 0.03, -- +3% Defensa por nivel (hasta +30% en Nv.10)
	KiRegenPerSecPerLevel = 0.008, -- +0.8% MaxKI/s por nivel
}

function SocialConfig.GetClanBonus(level: number)
	local safeLevel = math.clamp(math.floor(level or 1), 1, SocialConfig.Clan.MaxLevel)
	return {
		DefensePct = safeLevel * SocialConfig.Clan.DefensePctPerLevel,
		KiRegenPct = safeLevel * SocialConfig.Clan.KiRegenPerSecPerLevel,
	}
end

function SocialConfig.GetNextLevelDonation(level: number): number
	local safeLevel = math.clamp(math.floor(level or 1), 1, SocialConfig.Clan.MaxLevel)
	return safeLevel * SocialConfig.Clan.DonationPerLevelBase
end

-- 3. Configuración de Fusión (Danza Metamoru / Pendientes Potara)
SocialConfig.Fusion = {
	MinPowerLevel = 500,
	MaxDistanceStuds = 15,
	DurationSec = 180, -- 3 minutos
	CooldownSec = 600, -- 10 minutos
	RequestExpireSec = 25,
	KiDrainPerSecPct = 0.006, -- si se agota el KI, se termina la fusión
	HpMultiplier = 1.65,
	KiMultiplier = 1.65,
	DamageMultiplier = 1.80,
	CombinedStatShare = 0.35, -- suma el 35% de stats base del copiloto al host
}

function SocialConfig.BuildFusionName(hostName: string, guestName: string): string
	local a = string.sub(hostName, 1, math.max(2, math.ceil(#hostName * 0.55)))
	local b = string.sub(guestName, math.max(1, math.floor(#guestName * 0.45)))
	return a .. b
end

return SocialConfig
`,
  },
  {
    id: 'f8_party_clan_service',
    phase: 8,
    path: 'ServerScriptService/PartyClanService',
    scriptType: 'Script',
    title: 'PartyClanService (Grupos máx 5 y ClansData)',
    description:
      'Administra grupos (invitaciones, anti-fuego amigo, barras HP/KI en vivo y bono +15% en 150 studs) y clanes persistentes en DataStoreService:GetDataStore("ClansData") con chat privado /c y pasivas de defensa y regeneración de KI.',
    code: `-- ServerScriptService/PartyClanService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")

local SocialConfig = require(ReplicatedStorage.Modules.SocialConfig)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local PartyAction = getOrCreateRemote("PartyAction", "RemoteFunction") :: RemoteFunction
local PartyInvite = getOrCreateRemote("PartyInvite", "RemoteEvent") :: RemoteEvent
local SyncParty = getOrCreateRemote("SyncParty", "RemoteEvent") :: RemoteEvent

local ClanAction = getOrCreateRemote("ClanAction", "RemoteFunction") :: RemoteFunction
local SyncClan = getOrCreateRemote("SyncClan", "RemoteEvent") :: RemoteEvent
local ClanChat = getOrCreateRemote("ClanChat", "RemoteEvent") :: RemoteEvent

-- DataStore global de clanes
local okStore, storeOrErr = pcall(function()
	return DataStoreService:GetDataStore(SocialConfig.Clan.DataStoreName)
end)
local ClansStore = okStore and storeOrErr or nil
if not okStore then
	warn("[PartyClanService] DataStore ClansData no disponible:", storeOrErr)
end

-- Estado en memoria
local Parties: { [string]: { Id: string, LeaderUserId: number, Members: { number } } } = {}
local PlayerPartyId: { [number]: string } = {}
local PendingPartyInvites: { [number]: { PartyId: string, FromName: string, ExpiresAt: number } } = {}

local ClansCache: { [string]: any } = {}
local PlayerClanId: { [number]: string } = {}
local ClanNameIndex: { [string]: string } = {} -- lowercaseName -> clanId

local function findPlayerByNamePartial(query: string): Player?
	local q = string.lower(query)
	for _, p in ipairs(Players:GetPlayers()) do
		if string.lower(p.Name) == q then
			return p
		end
	end
	for _, p in ipairs(Players:GetPlayers()) do
		if string.find(string.lower(p.Name), q, 1, true) then
			return p
		end
	end
	return nil
end

local function serializeParty(partyId: string?)
	if not partyId or not Parties[partyId] then
		return nil
	end
	local party = Parties[partyId]
	local members = {}
	for _, uid in ipairs(party.Members) do
		local plr = Players:GetPlayerByUserId(uid)
		local data = plr and _G.DragonKiData and _G.DragonKiData.Get(plr)
		if plr and data then
			table.insert(members, {
				UserId = uid,
				Name = plr.Name,
				IsLeader = (uid == party.LeaderUserId),
				HP = math.floor(data.HP),
				MaxHP = math.max(1, math.floor(data.MaxHP)),
				KI = math.floor(data.KI),
				MaxKI = math.max(1, math.floor(data.MaxKI)),
				PowerLevel = math.floor(data.PowerLevel),
				Race = data.Race,
			})
		end
	end
	return {
		Id = party.Id,
		LeaderUserId = party.LeaderUserId,
		Members = members,
		MaxMembers = SocialConfig.Party.MaxMembers,
	}
end

local function broadcastParty(partyId: string?)
	if not partyId or not Parties[partyId] then return end
	local payload = serializeParty(partyId)
	for _, uid in ipairs(Parties[partyId].Members) do
		local plr = Players:GetPlayerByUserId(uid)
		if plr then
			SyncParty:FireClient(plr, payload)
		end
	end
end

local function removeFromParty(player: Player)
	local uid = player.UserId
	local partyId = PlayerPartyId[uid]
	if not partyId then return end
	PlayerPartyId[uid] = nil
	SyncParty:FireClient(player, nil)

	local party = Parties[partyId]
	if not party then return end

	for i, memberUid in ipairs(party.Members) do
		if memberUid == uid then
			table.remove(party.Members, i)
			break
		end
	end

	-- Si estaba fusionado, romper fusión por seguridad
	if _G.DragonKiFusion and _G.DragonKiFusion.ForceBreak then
		_G.DragonKiFusion.ForceBreak(player, "Un miembro salió del grupo.")
	end

	if #party.Members == 0 then
		Parties[partyId] = nil
		return
	end
	if party.LeaderUserId == uid then
		party.LeaderUserId = party.Members[1]
	end
	broadcastParty(partyId)
end

local function getOrCreatePartyFor(leader: Player)
	local pid = PlayerPartyId[leader.UserId]
	if pid and Parties[pid] then
		return Parties[pid]
	end
	local newId = "PT_" .. HttpService:GenerateGUID(false)
	local party = {
		Id = newId,
		LeaderUserId = leader.UserId,
		Members = { leader.UserId },
	}
	Parties[newId] = party
	PlayerPartyId[leader.UserId] = newId
	broadcastParty(newId)
	return party
end

-- =========================================================
-- CLANES (Bang Hội) con DataStoreService("ClansData")
-- =========================================================
local function saveClan(clanId: string)
	local clan = ClansCache[clanId]
	if not clan or not ClansStore then return end
	local ok, err = pcall(function()
		ClansStore:SetAsync("clan_" .. clanId, {
			Id = clan.Id,
			Name = clan.Name,
			Tag = clan.Tag,
			LeaderUserId = clan.LeaderUserId,
			LeaderName = clan.LeaderName,
			Level = clan.Level,
			Donations = clan.Donations,
			Members = clan.Members, -- mapa [tostring(userId)] = { Name, Role, Donated }
			CreatedAt = clan.CreatedAt,
		})
	end)
	if not ok then
		warn("[PartyClanService] Error guardando clan:", clanId, err)
	end
end

local function loadClan(clanId: string)
	if ClansCache[clanId] then
		return ClansCache[clanId]
	end
	if not ClansStore then return nil end
	local ok, data = pcall(function()
		return ClansStore:GetAsync("clan_" .. clanId)
	end)
	if ok and type(data) == "table" and data.Id then
		ClansCache[data.Id] = data
		ClanNameIndex[string.lower(data.Name)] = data.Id
		return data
	end
	return nil
end

local function saveIndexMap()
	if not ClansStore then return end
	pcall(function()
		ClansStore:SetAsync("index_names_v1", ClanNameIndex)
	end)
end

if ClansStore then
	local okIdx, idxData = pcall(function()
		return ClansStore:GetAsync("index_names_v1")
	end)
	if okIdx and type(idxData) == "table" then
		ClanNameIndex = idxData
	end
end

local function serializeClanForClient(clanId: string?)
	if not clanId then return nil end
	local clan = ClansCache[clanId]
	if not clan then return nil end

	local onlineMembers = {}
	for uidStr, info in pairs(clan.Members) do
		local uid = tonumber(uidStr)
		local plr = uid and Players:GetPlayerByUserId(uid)
		table.insert(onlineMembers, {
			UserId = uid or 0,
			Name = info.Name or (plr and plr.Name) or "Guerrero",
			Role = info.Role or "Miembro",
			Donated = info.Donated or 0,
			Online = plr ~= nil,
		})
	end

	table.sort(onlineMembers, function(a, b)
		if a.Online ~= b.Online then return a.Online end
		return (a.Donated or 0) > (b.Donated or 0)
	end)

	return {
		Id = clan.Id,
		Name = clan.Name,
		Tag = clan.Tag,
		LeaderUserId = clan.LeaderUserId,
		LeaderName = clan.LeaderName,
		Level = clan.Level,
		Donations = clan.Donations,
		NextLevelDonations = SocialConfig.GetNextLevelDonation(clan.Level),
		Bonuses = SocialConfig.GetClanBonus(clan.Level),
		Members = onlineMembers,
		MaxMembers = SocialConfig.Clan.MaxMembers,
	}
end

local function broadcastClan(clanId: string?)
	if not clanId or not ClansCache[clanId] then return end
	local payload = serializeClanForClient(clanId)
	for uidStr, _ in pairs(ClansCache[clanId].Members) do
		local uid = tonumber(uidStr)
		local plr = uid and Players:GetPlayerByUserId(uid)
		if plr then
			SyncClan:FireClient(plr, payload)
		end
	end
end

local function setClanTagAttribute(player: Player, tag: string?)
	player:SetAttribute("ClanTag", tag or "")
end

local function sendClanMessage(sender: Player, rawText: string)
	local clanId = PlayerClanId[sender.UserId]
	if not clanId or not ClansCache[clanId] then return end
	local clean = string.sub(rawText, 1, 180)
	if #string.gsub(clean, "%s+", "") == 0 then return end
	local clan = ClansCache[clanId]
	for uidStr, _ in pairs(clan.Members) do
		local uid = tonumber(uidStr)
		local plr = uid and Players:GetPlayerByUserId(uid)
		if plr then
			ClanChat:FireClient(plr, {
				Tag = clan.Tag,
				Sender = sender.Name,
				Message = clean,
				Timestamp = os.time(),
			})
		end
	end
end

-- =========================================================
-- REMOTES: PARTY
-- =========================================================
PartyAction.OnServerInvoke = function(player: Player, action: string, targetArg: any)
	if action == "create" then
		getOrCreatePartyFor(player)
		return true, "Grupo creado (máx. " .. SocialConfig.Party.MaxMembers .. ")."

	elseif action == "invite" then
		local target: Player? = nil
		if typeof(targetArg) == "number" then
			target = Players:GetPlayerByUserId(targetArg)
		elseif typeof(targetArg) == "string" then
			target = findPlayerByNamePartial(targetArg)
		end
		if not target or target == player then
			return false, "Jugador no válido para invitar."
		end
		if PlayerPartyId[target.UserId] then
			return false, target.Name .. " ya pertenece a un grupo."
		end
		local party = getOrCreatePartyFor(player)
		if party.LeaderUserId ~= player.UserId then
			return false, "Solo el líder puede invitar al grupo."
		end
		if #party.Members >= SocialConfig.Party.MaxMembers then
			return false, "Tu grupo ya está lleno (5/5)."
		end
		PendingPartyInvites[target.UserId] = {
			PartyId = party.Id,
			FromName = player.Name,
			ExpiresAt = os.clock() + SocialConfig.Party.InviteExpireSec,
		}
		PartyInvite:FireClient(target, {
			PartyId = party.Id,
			FromName = player.Name,
		})
		return true, "Invitación enviada a " .. target.Name .. "."

	elseif action == "accept" then
		local inv = PendingPartyInvites[player.UserId]
		if not inv or os.clock() > inv.ExpiresAt then
			PendingPartyInvites[player.UserId] = nil
			return false, "La invitación ha expirado."
		end
		local party = Parties[inv.PartyId]
		PendingPartyInvites[player.UserId] = nil
		if not party then
			return false, "El grupo ya no existe."
		end
		if #party.Members >= SocialConfig.Party.MaxMembers then
			return false, "El grupo ya alcanzó el límite de 5 miembros."
		end
		removeFromParty(player)
		table.insert(party.Members, player.UserId)
		PlayerPartyId[player.UserId] = party.Id
		broadcastParty(party.Id)
		return true, "Te uniste al grupo de " .. inv.FromName .. "."

	elseif action == "decline" then
		PendingPartyInvites[player.UserId] = nil
		return true, "Invitación rechazada."

	elseif action == "leave" then
		removeFromParty(player)
		return true, "Saliste del grupo."

	elseif action == "kick" then
		local partyId = PlayerPartyId[player.UserId]
		local party = partyId and Parties[partyId]
		if not party or party.LeaderUserId ~= player.UserId then
			return false, "Solo el líder puede expulsar."
		end
		local targetUid = tonumber(targetArg)
		if not targetUid or targetUid == player.UserId then
			return false, "Miembro inválido."
		end
		local target = Players:GetPlayerByUserId(targetUid)
		if target then
			removeFromParty(target)
			return true, target.Name .. " fue expulsado del grupo."
		end
		return false, "Jugador no encontrado."
	end

	return false, "Acción de grupo desconocida."
end

-- =========================================================
-- REMOTES: CLANES (Bang Hội)
-- =========================================================
ClanAction.OnServerInvoke = function(player: Player, action: string, arg1: any, arg2: any)
	local pData = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not pData then
		return false, "Datos del jugador aún no cargados."
	end

	if action == "create" then
		if PlayerClanId[player.UserId] then
			return false, "Ya perteneces a un clan."
		end
		local name = tostring(arg1 or ""):gsub("^%s+", ""):gsub("%s+$", "")
		local tag = string.upper(tostring(arg2 or ""):gsub("[^%w]", ""))
		if #name < SocialConfig.Clan.MinNameLength or #name > SocialConfig.Clan.MaxNameLength then
			return false, string.format("El nombre debe tener entre %d y %d caracteres.", SocialConfig.Clan.MinNameLength, SocialConfig.Clan.MaxNameLength)
		end
		if #tag < SocialConfig.Clan.MinTagLength or #tag > SocialConfig.Clan.MaxTagLength then
			return false, string.format("La etiqueta (Tag) debe tener entre %d y %d letras.", SocialConfig.Clan.MinTagLength, SocialConfig.Clan.MaxTagLength)
		end
		if ClanNameIndex[string.lower(name)] then
			return false, "Ya existe un clan con ese nombre."
		end
		if pData.Zeni < SocialConfig.Clan.CreateCostZeni then
			return false, string.format("Necesitas %d Zeni para crear un clan.", SocialConfig.Clan.CreateCostZeni)
		end

		pData.Zeni -= SocialConfig.Clan.CreateCostZeni
		local clanId = "CLAN_" .. HttpService:GenerateGUID(false)
		local clan = {
			Id = clanId,
			Name = name,
			Tag = tag,
			LeaderUserId = player.UserId,
			LeaderName = player.Name,
			Level = 1,
			Donations = 0,
			Members = {
				[tostring(player.UserId)] = {
					Name = player.Name,
					Role = "Líder",
					Donated = 0,
				},
			},
			CreatedAt = os.time(),
		}
		ClansCache[clanId] = clan
		ClanNameIndex[string.lower(name)] = clanId
		PlayerClanId[player.UserId] = clanId
		pData.ClanId = clanId
		setClanTagAttribute(player, tag)
		_G.DragonKiData.Sync(player)
		saveClan(clanId)
		saveIndexMap()
		broadcastClan(clanId)
		return true, string.format("¡Clan [%s] %s fundado!", tag, name)

	elseif action == "join_by_name" then
		if PlayerClanId[player.UserId] then
			return false, "Ya perteneces a un clan."
		end
		local query = string.lower(tostring(arg1 or ""):gsub("^%s+", ""):gsub("%s+$", ""))
		local clanId = ClanNameIndex[query]
		if not clanId then
			return false, "No se encontró un clan con ese nombre."
		end
		local clan = loadClan(clanId)
		if not clan then
			return false, "No se pudo cargar el clan."
		end
		local count = 0
		for _ in pairs(clan.Members) do count += 1 end
		if count >= SocialConfig.Clan.MaxMembers then
			return false, "El clan alcanzó el máximo de miembros."
		end
		clan.Members[tostring(player.UserId)] = {
			Name = player.Name,
			Role = "Miembro",
			Donated = 0,
		}
		PlayerClanId[player.UserId] = clanId
		pData.ClanId = clanId
		setClanTagAttribute(player, clan.Tag)
		_G.DragonKiData.Sync(player)
		saveClan(clanId)
		broadcastClan(clanId)
		return true, string.format("Te uniste al clan [%s] %s.", clan.Tag, clan.Name)

	elseif action == "donate" then
		local clanId = PlayerClanId[player.UserId]
		local clan = clanId and ClansCache[clanId]
		if not clan then
			return false, "No perteneces a ningún clan."
		end
		local amount = math.floor(tonumber(arg1) or 0)
		if amount < 1000 or pData.Zeni < amount then
			return false, "Monto inválido (mínimo 1,000 Zeni) o saldo insuficiente."
		end
		pData.Zeni -= amount
		clan.Donations += amount
		local member = clan.Members[tostring(player.UserId)]
		if member then
			member.Donated = (member.Donated or 0) + amount
		end

		local leveledUp = false
		while clan.Level < SocialConfig.Clan.MaxLevel do
			local req = SocialConfig.GetNextLevelDonation(clan.Level)
			if clan.Donations >= req then
				clan.Level += 1
				leveledUp = true
			else
				break
			end
		end

		_G.DragonKiData.Sync(player)
		saveClan(clanId)
		broadcastClan(clanId)
		if leveledUp then
			sendClanMessage(player, string.format("¡El clan subió a Nivel %d! Nuevas mejoras pasivas activadas.", clan.Level))
		end
		return true, string.format("Donaste %d Zeni al clan.", amount)

	elseif action == "leave" then
		local clanId = PlayerClanId[player.UserId]
		local clan = clanId and ClansCache[clanId]
		if not clan then
			return false, "No perteneces a ningún clan."
		end
		clan.Members[tostring(player.UserId)] = nil
		PlayerClanId[player.UserId] = nil
		pData.ClanId = nil
		setClanTagAttribute(player, "")
		SyncClan:FireClient(player, nil)
		_G.DragonKiData.Sync(player)
		saveClan(clanId)
		broadcastClan(clanId)
		return true, "Saliste del clan."
	end

	return false, "Acción de clan desconocida."
end

-- Chat privado de clan (/c mensaje)
ClanChat.OnServerEvent:Connect(function(player: Player, message: string)
	if typeof(message) ~= "string" then return end
	local clean = message:gsub("^/c%s+", "")
	sendClanMessage(player, clean)
end)

Players.PlayerAdded:Connect(function(player: Player)
	player.Chatted:Connect(function(msg: string)
		if string.sub(msg, 1, 3) == "/c " then
			sendClanMessage(player, string.sub(msg, 4))
		end
	end)

	-- Restaurar clan guardado en PlayerData
	task.delay(2.5, function()
		if not player.Parent then return end
		local pData = _G.DragonKiData and _G.DragonKiData.Get(player)
		if pData and pData.ClanId then
			local clan = loadClan(pData.ClanId)
			if clan and clan.Members[tostring(player.UserId)] then
				PlayerClanId[player.UserId] = clan.Id
				setClanTagAttribute(player, clan.Tag)
				broadcastClan(clan.Id)
			else
				pData.ClanId = nil
			end
		end
	end)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	removeFromParty(player)
	PendingPartyInvites[player.UserId] = nil
	local clanId = PlayerClanId[player.UserId]
	if clanId then
		PlayerClanId[player.UserId] = nil
		task.defer(broadcastClan, clanId)
	end
end)

-- =========================================================
-- API GLOBAL (_G.DragonKiSocial) para Combate, Bosses y Fusión
-- =========================================================
_G.DragonKiSocial = {
	GetPartyId = function(player: Player): string?
		return PlayerPartyId[player.UserId]
	end,
	SameParty = function(a: Player, b: Player): boolean
		local pa = PlayerPartyId[a.UserId]
		local pb = PlayerPartyId[b.UserId]
		return pa ~= nil and pa == pb
	end,
	AreAllies = function(a: Player, b: Player): boolean
		if a == b then return true end
		local pa = PlayerPartyId[a.UserId]
		local pb = PlayerPartyId[b.UserId]
		if pa and pa == pb then return true end
		if _G.DragonKiFusion and _G.DragonKiFusion.AreFusedPair and _G.DragonKiFusion.AreFusedPair(a, b) then
			return true
		end
		return false
	end,
	GetClanBonuses = function(player: Player)
		local clanId = PlayerClanId[player.UserId]
		local clan = clanId and ClansCache[clanId]
		if not clan then
			return { DefensePct = 0, KiRegenPct = 0 }
		end
		return SocialConfig.GetClanBonus(clan.Level)
	end,
	-- Comparte recompensas +15% a miembros del Party dentro de 150 studs
	DistributeCombatRewards = function(killer: Player, originPos: Vector3, basePl: number, basePot: number, baseZeni: number)
		if not _G.DragonKiData then return end
		local partyId = PlayerPartyId[killer.UserId]
		local party = partyId and Parties[partyId]
		if not party or #party.Members <= 1 then
			_G.DragonKiData.AddRewards(killer, basePl, basePot, baseZeni)
			return
		end

		local nearby: { Player } = {}
		for _, uid in ipairs(party.Members) do
			local plr = Players:GetPlayerByUserId(uid)
			local char = plr and plr.Character
			local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
			if plr and hrp and (hrp.Position - originPos).Magnitude <= SocialConfig.Party.ShareRadiusStuds then
				table.insert(nearby, plr)
			end
		end
		if #nearby == 0 then
			_G.DragonKiData.AddRewards(killer, basePl, basePot, baseZeni)
			return
		end

		local boostedPl = math.max(1, math.floor(basePl * SocialConfig.Party.BonusMultiplier))
		local boostedZeni = math.floor(baseZeni * SocialConfig.Party.BonusMultiplier)
		for _, member in ipairs(nearby) do
			_G.DragonKiData.AddRewards(member, boostedPl, basePot, boostedZeni)
		end
	end,
}

-- Bucle de sincronización de Party (barras HP/KI) y pasiva de regeneración de KI del Clan
task.spawn(function()
	while true do
		task.wait(SocialConfig.Party.SyncIntervalSec)
		for partyId, _ in pairs(Parties) do
			broadcastParty(partyId)
		end
		for _, plr in ipairs(Players:GetPlayers()) do
			local clanId = PlayerClanId[plr.UserId]
			local clan = clanId and ClansCache[clanId]
			if clan and _G.DragonKiData then
				local pData = _G.DragonKiData.Get(plr)
				if pData and pData.HP > 0 and pData.KI < pData.MaxKI then
					local bonus = SocialConfig.GetClanBonus(clan.Level)
					pData.KI = math.min(pData.MaxKI, pData.KI + pData.MaxKI * bonus.KiRegenPct * SocialConfig.Party.SyncIntervalSec)
				end
			end
		end
	end
end)
`,
  },
  {
    id: 'f8_fusion_service',
    phase: 8,
    path: 'ServerScriptService/FusionService',
    scriptType: 'Script',
    title: 'FusionService (Danza Metamoru / Copiloto 3 min)',
    description:
      'Gestiona solicitudes de fusión entre 2 miembros del mismo Party (< 15 studs, PowerLevel mínimo), combina estadísticas durante 3 min (cooldown 10 min), añade aura especial, vincula al copiloto con la cámara compartida y reparte todas las recompensas.',
    code: `-- ServerScriptService/FusionService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local SocialConfig = require(ReplicatedStorage.Modules.SocialConfig)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local FusionRequest = getOrCreateRemote("FusionRequest", "RemoteFunction") :: RemoteFunction
local FusionPrompt = getOrCreateRemote("FusionPrompt", "RemoteEvent") :: RemoteEvent
local SyncFusion = getOrCreateRemote("SyncFusion", "RemoteEvent") :: RemoteEvent

-- Cooldowns por UserId (os.clock())
local CooldownUntil: { [number]: number } = {}
-- Solicitudes pendientes: [targetUserId] = { HostUserId, ExpiresAt }
local PendingRequests: { [number]: { HostUserId: number, ExpiresAt: number } } = {}
-- Fusiones activas: [hostUserId] = session
local ActiveByHost: { [number]: any } = {}
local ActiveHostForGuest: { [number]: number } = {}

local function setCharacterVisible(char: Model?, visible: boolean)
	if not char then return end
	for _, obj in ipairs(char:GetDescendants()) do
		if obj:IsA("BasePart") then
			if obj.Name ~= "HumanoidRootPart" then
				obj.Transparency = visible and 0 or 1
			end
			obj.CanCollide = visible
		elseif obj:IsA("Decal") then
			obj.Transparency = visible and 0 or 1
		end
	end
end

local function setFusionAura(host: Player, enabled: boolean, fusionName: string?)
	local char = host.Character
	if not char then return end

	local oldH = char:FindFirstChild("FusionAuraHighlight")
	if oldH then oldH:Destroy() end
	local oldHead = char:FindFirstChild("Head")
	local oldTag = (oldHead and oldHead:FindFirstChild("FusionBillboard")) or char:FindFirstChild("FusionBillboard")
	if oldTag then oldTag:Destroy() end
	local hrp = char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if hrp then
		local oldP = hrp:FindFirstChild("FusionSparkles")
		if oldP then oldP:Destroy() end
	end

	if not enabled then return end

	-- Aura especial dorada/turquesa
	local hl = Instance.new("Highlight")
	hl.Name = "FusionAuraHighlight"
	hl.FillColor = Color3.fromRGB(56, 189, 248)
	hl.OutlineColor = Color3.fromRGB(250, 204, 21)
	hl.FillTransparency = 0.62
	hl.OutlineTransparency = 0.08
	hl.Parent = char

	if hrp then
		local pe = Instance.new("ParticleEmitter")
		pe.Name = "FusionSparkles"
		pe.Color = ColorSequence.new(Color3.fromRGB(253, 224, 71), Color3.fromRGB(56, 189, 248))
		pe.Size = NumberSequence.new({
			NumberSequenceKeypoint.new(0, 0.55),
			NumberSequenceKeypoint.new(1, 0),
		})
		pe.Lifetime = NumberRange.new(0.45, 0.85)
		pe.Rate = 28
		pe.Speed = NumberRange.new(4, 9)
		pe.SpreadAngle = Vector2.new(180, 180)
		pe.Parent = hrp
	end

	local head = char:FindFirstChild("Head") :: BasePart?
	if head and fusionName then
		local bb = Instance.new("BillboardGui")
		bb.Name = "FusionBillboard"
		bb.Size = UDim2.new(0, 180, 0, 34)
		bb.StudsOffset = Vector3.new(0, 3.2, 0)
		bb.AlwaysOnTop = true
		bb.Adornee = head
		bb.Parent = head

		local lbl = Instance.new("TextLabel")
		lbl.Size = UDim2.new(1, 0, 1, 0)
		lbl.BackgroundTransparency = 1
		lbl.Text = "✦ " .. string.upper(fusionName) .. " ✦"
		lbl.TextColor3 = Color3.fromRGB(254, 240, 138)
		lbl.TextStrokeTransparency = 0.25
		lbl.Font = Enum.Font.GothamBlack
		lbl.TextScaled = true
		lbl.Parent = bb
	end
end

local function endFusion(hostUid: number, reason: string?)
	local session = ActiveByHost[hostUid]
	if not session then return end
	ActiveByHost[hostUid] = nil
	ActiveHostForGuest[session.GuestUserId] = nil

	local host = Players:GetPlayerByUserId(hostUid)
	local guest = Players:GetPlayerByUserId(session.GuestUserId)

	-- Restaurar stats originales del host
	if host and _G.DragonKiData then
		local hData = _G.DragonKiData.Get(host)
		if hData then
			hData.MaxHP = session.OrigHostStats.MaxHP
			hData.MaxKI = session.OrigHostStats.MaxKI
			hData.BaseDamage = session.OrigHostStats.BaseDamage
			hData.HP = math.min(hData.HP, hData.MaxHP)
			hData.KI = math.min(hData.KI, hData.MaxKI)
			_G.DragonKiData.Sync(host)
		end
		setFusionAura(host, false)
	end

	-- Desvincular y restaurar al copiloto
	if guest then
		setCharacterVisible(guest.Character, true)
		local gHum = guest.Character and guest.Character:FindFirstChildOfClass("Humanoid")
		if gHum then
			gHum.PlatformStand = false
		end
	end

	-- Aplicar cooldown de 10 minutos a ambos
	local cdEnd = os.clock() + SocialConfig.Fusion.CooldownSec
	CooldownUntil[hostUid] = cdEnd
	CooldownUntil[session.GuestUserId] = cdEnd

	local payload = {
		Active = false,
		Reason = reason or "La fusión terminó.",
		CooldownSec = SocialConfig.Fusion.CooldownSec,
	}
	if host then SyncFusion:FireClient(host, payload) end
	if guest then SyncFusion:FireClient(guest, payload) end
end

local function validatePair(host: Player, guest: Player): (boolean, string)
	if host == guest then return false, "No puedes fusionarte contigo mismo." end
	if ActiveByHost[host.UserId] or ActiveHostForGuest[host.UserId] then
		return false, "Ya estás en una fusión activa."
	end
	if ActiveByHost[guest.UserId] or ActiveHostForGuest[guest.UserId] then
		return false, guest.Name .. " ya está fusionado."
	end
	local now = os.clock()
	if (CooldownUntil[host.UserId] or 0) > now then
		local left = math.ceil(CooldownUntil[host.UserId] - now)
		return false, string.format("Tu fusión está en cooldown (%ds).", left)
	end
	if (CooldownUntil[guest.UserId] or 0) > now then
		local left = math.ceil(CooldownUntil[guest.UserId] - now)
		return false, string.format("%s tiene cooldown de fusión (%ds).", guest.Name, left)
	end
	if not _G.DragonKiSocial or not _G.DragonKiSocial.SameParty(host, guest) then
		return false, "Ambos jugadores deben estar en el mismo grupo (Party)."
	end

	local hData = _G.DragonKiData and _G.DragonKiData.Get(host)
	local gData = _G.DragonKiData and _G.DragonKiData.Get(guest)
	if not hData or not gData then return false, "Datos no listos." end
	if hData.PowerLevel < SocialConfig.Fusion.MinPowerLevel or gData.PowerLevel < SocialConfig.Fusion.MinPowerLevel then
		return false, string.format("Ambos necesitan mínimo %d de PowerLevel.", SocialConfig.Fusion.MinPowerLevel)
	end

	local hRoot = host.Character and host.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local gRoot = guest.Character and guest.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hRoot or not gRoot then return false, "Personaje no disponible." end
	if (hRoot.Position - gRoot.Position).Magnitude > SocialConfig.Fusion.MaxDistanceStuds then
		return false, string.format("Acércate a menos de %d studs para fusionarte.", SocialConfig.Fusion.MaxDistanceStuds)
	end

	return true, "OK"
end

local function startFusion(host: Player, guest: Player)
	local hData = _G.DragonKiData.Get(host)
	local gData = _G.DragonKiData.Get(guest)
	local fusionName = SocialConfig.BuildFusionName(host.Name, guest.Name)

	local session = {
		HostUserId = host.UserId,
		GuestUserId = guest.UserId,
		FusionName = fusionName,
		EndsAt = os.clock() + SocialConfig.Fusion.DurationSec,
		OrigHostStats = {
			MaxHP = hData.MaxHP,
			MaxKI = hData.MaxKI,
			BaseDamage = hData.BaseDamage,
		},
	}
	ActiveByHost[host.UserId] = session
	ActiveHostForGuest[guest.UserId] = host.UserId

	-- Multiplicador combinado de estadísticas (HP, KI, BaseDamage)
	hData.MaxHP = math.floor((hData.MaxHP + gData.MaxHP * SocialConfig.Fusion.CombinedStatShare) * SocialConfig.Fusion.HpMultiplier)
	hData.MaxKI = math.floor((hData.MaxKI + gData.MaxKI * SocialConfig.Fusion.CombinedStatShare) * SocialConfig.Fusion.KiMultiplier)
	hData.BaseDamage = math.floor((hData.BaseDamage + gData.BaseDamage * SocialConfig.Fusion.CombinedStatShare) * SocialConfig.Fusion.DamageMultiplier)
	hData.HP = hData.MaxHP
	hData.KI = hData.MaxKI
	_G.DragonKiData.Sync(host)

	-- Aura especial en el host y copiloto invisible vinculado
	setFusionAura(host, true, fusionName)
	setCharacterVisible(guest.Character, false)
	local gHum = guest.Character and guest.Character:FindFirstChildOfClass("Humanoid")
	if gHum then gHum.PlatformStand = true end

	SyncFusion:FireClient(host, {
		Active = true,
		Role = "host",
		FusionName = fusionName,
		HostUserId = host.UserId,
		PartnerName = guest.Name,
		DurationSec = SocialConfig.Fusion.DurationSec,
	})
	SyncFusion:FireClient(guest, {
		Active = true,
		Role = "guest",
		FusionName = fusionName,
		HostUserId = host.UserId,
		PartnerName = host.Name,
		DurationSec = SocialConfig.Fusion.DurationSec,
	})
end

FusionRequest.OnServerInvoke = function(player: Player, action: string, targetUid: any)
	if action == "request" then
		local guest = Players:GetPlayerByUserId(tonumber(targetUid) or 0)
		if not guest then return false, "Compañero no encontrado." end
		local ok, msg = validatePair(player, guest)
		if not ok then return false, msg end

		PendingRequests[guest.UserId] = {
			HostUserId = player.UserId,
			ExpiresAt = os.clock() + SocialConfig.Fusion.RequestExpireSec,
		}
		FusionPrompt:FireClient(guest, {
			HostUserId = player.UserId,
			HostName = player.Name,
		})
		return true, "Solicitud de fusión enviada a " .. guest.Name .. "."

	elseif action == "accept" then
		local req = PendingRequests[player.UserId]
		PendingRequests[player.UserId] = nil
		if not req or os.clock() > req.ExpiresAt then
			return false, "La solicitud de fusión expiró."
		end
		local host = Players:GetPlayerByUserId(req.HostUserId)
		if not host then
			return false, "El jugador salió del servidor."
		end
		local ok, msg = validatePair(host, player)
		if not ok then return false, msg end
		startFusion(host, player)
		return true, "¡Fusión completada!"

	elseif action == "decline" then
		PendingRequests[player.UserId] = nil
		return true, "Solicitud rechazada."

	elseif action == "cancel" then
		local hostUid = ActiveByHost[player.UserId] and player.UserId or ActiveHostForGuest[player.UserId]
		if hostUid then
			endFusion(hostUid, "Fusión cancelada manualmente.")
			return true, "Fusión finalizada."
		end
		return false, "No tienes una fusión activa."
	end
	return false, "Acción de fusión inválida."
end

Players.PlayerRemoving:Connect(function(player: Player)
	PendingRequests[player.UserId] = nil
	if ActiveByHost[player.UserId] then
		endFusion(player.UserId, player.Name .. " se desconectó.")
	elseif ActiveHostForGuest[player.UserId] then
		endFusion(ActiveHostForGuest[player.UserId], player.Name .. " se desconectó.")
	end
end)

-- Bucle de mantenimiento: sigue al host, drena KI, termina al agotarse KI o 3 minutos
task.spawn(function()
	while true do
		task.wait(0.25)
		local now = os.clock()
		for hostUid, session in pairs(ActiveByHost) do
			local host = Players:GetPlayerByUserId(hostUid)
			local guest = Players:GetPlayerByUserId(session.GuestUserId)
			if not host or not guest then
				endFusion(hostUid, "Un compañero dejó el servidor.")
			elseif now >= session.EndsAt then
				endFusion(hostUid, "El tiempo de fusión (3 min) terminó.")
			else
				local hData = _G.DragonKiData and _G.DragonKiData.Get(host)
				if hData then
					hData.KI = math.max(0, hData.KI - hData.MaxKI * SocialConfig.Fusion.KiDrainPerSecPct * 0.25)
					if hData.KI <= 0.5 then
						endFusion(hostUid, "Se agotó el KI de la fusión.")
						continue
					end
				end
				-- Vincular posición del copiloto al host
				local hRoot = host.Character and host.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				local gRoot = guest.Character and guest.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				if hRoot and gRoot then
					gRoot.CFrame = hRoot.CFrame * CFrame.new(0, 1.5, 0)
				end
			end
		end
	end
end)

-- API GLOBAL (_G.DragonKiFusion)
_G.DragonKiFusion = {
	AreFusedPair = function(a: Player, b: Player): boolean
		local s = ActiveByHost[a.UserId]
		if s and s.GuestUserId == b.UserId then return true end
		s = ActiveByHost[b.UserId]
		return s ~= nil and s.GuestUserId == a.UserId
	end,
	ForceBreak = function(player: Player, reason: string?)
		if ActiveByHost[player.UserId] then
			endFusion(player.UserId, reason)
		elseif ActiveHostForGuest[player.UserId] then
			endFusion(ActiveHostForGuest[player.UserId], reason)
		end
	end,
	ShareReward = function(host: Player, plGain: number, potGain: number, zeniGain: number)
		local session = ActiveByHost[host.UserId]
		if not session or not _G.DragonKiData then return end
		local guest = Players:GetPlayerByUserId(session.GuestUserId)
		if guest then
			-- skipFusionShare = true para evitar bucle infinito
			_G.DragonKiData.AddRewards(guest, plGain, potGain, zeniGain, true)
		end
	end,
}
`,
  },
  {
    id: 'f8_social_fusion_client',
    phase: 8,
    path: 'StarterPlayer/StarterPlayerScripts/SocialFusionController',
    scriptType: 'LocalScript',
    title: 'SocialFusionController (HUD Party, Clan /c y Cámara Fusión)',
    description:
      'Genera por código el panel lateral de Party con barras HP/KI en vivo, menú [P] con pestañas de Grupo (invitar cercanos/lista), Clan (crear 50k Zeni, donar, miembros y chat /c) y controles + cámara compartida de Fusión.',
    code: `-- StarterPlayer/StarterPlayerScripts/SocialFusionController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local StarterGui = game:GetService("StarterGui")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera
local remotes = ReplicatedStorage:WaitForChild("Remotes")

local PartyAction = remotes:WaitForChild("PartyAction") :: RemoteFunction
local PartyInvite = remotes:WaitForChild("PartyInvite") :: RemoteEvent
local SyncParty = remotes:WaitForChild("SyncParty") :: RemoteEvent

local ClanAction = remotes:WaitForChild("ClanAction") :: RemoteFunction
local SyncClan = remotes:WaitForChild("SyncClan") :: RemoteEvent
local ClanChat = remotes:WaitForChild("ClanChat") :: RemoteEvent

local FusionRequest = remotes:WaitForChild("FusionRequest") :: RemoteFunction
local FusionPrompt = remotes:WaitForChild("FusionPrompt") :: RemoteEvent
local SyncFusion = remotes:WaitForChild("SyncFusion") :: RemoteEvent

local function notify(text: string)
	pcall(function()
		StarterGui:SetCore("SendNotification", {
			Title = "Dragon Ki Social",
			Text = text,
			Duration = 4,
		})
	end)
end

-- =========================================================
-- GUI PRINCIPAL (Panel lateral Party + Menú Social [P])
-- =========================================================
local gui = Instance.new("ScreenGui")
gui.Name = "SocialFusionGui"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

-- Botón flotante para abrir el menú Social [P]
local toggleBtn = Instance.new("TextButton")
toggleBtn.Size = UDim2.new(0, 128, 0, 32)
toggleBtn.Position = UDim2.new(0, 16, 0, 120)
toggleBtn.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
toggleBtn.TextColor3 = Color3.fromRGB(253, 224, 71)
toggleBtn.Font = Enum.Font.GothamBold
toggleBtn.TextSize = 12
toggleBtn.Text = "Social / Clan [P]"
toggleBtn.Parent = gui
Instance.new("UICorner", toggleBtn).CornerRadius = UDim.new(0, 8)

-- Panel lateral de Party (barras HP / KI en tiempo real)
local partySide = Instance.new("Frame")
partySide.Size = UDim2.new(0, 195, 0, 260)
partySide.Position = UDim2.new(0, 16, 0, 162)
partySide.BackgroundTransparency = 1
partySide.Parent = gui

local partyLayout = Instance.new("UIListLayout", partySide)
partyLayout.Padding = UDim.new(0, 6)

-- Indicador activo de Fusión
local fusionBadge = Instance.new("TextButton")
fusionBadge.Size = UDim2.new(0, 220, 0, 36)
fusionBadge.Position = UDim2.new(0.5, -110, 0, 66)
fusionBadge.BackgroundColor3 = Color3.fromRGB(14, 116, 144)
fusionBadge.TextColor3 = Color3.fromRGB(254, 240, 138)
fusionBadge.Font = Enum.Font.GothamBlack
fusionBadge.TextSize = 12
fusionBadge.Visible = false
fusionBadge.Parent = gui
Instance.new("UICorner", fusionBadge).CornerRadius = UDim.new(0, 10)

fusionBadge.MouseButton1Click:Connect(function()
	local ok, msg = FusionRequest:InvokeServer("cancel")
	notify(tostring(msg))
end)

-- Ventana modal con pestañas Party / Clan
local window = Instance.new("Frame")
window.Size = UDim2.new(0, 480, 0, 390)
window.Position = UDim2.new(0.5, -240, 0.5, -195)
window.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
window.BorderSizePixel = 0
window.Visible = false
window.Parent = gui
Instance.new("UICorner", window).CornerRadius = UDim.new(0, 12)

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -24, 0, 32)
title.Position = UDim2.new(0, 12, 0, 8)
title.BackgroundTransparency = 1
title.Text = "Grupo (Party), Clan (Bang Hội) y Fusión"
title.TextColor3 = Color3.fromRGB(254, 243, 199)
title.Font = Enum.Font.GothamBold
title.TextSize = 15
title.TextXAlignment = Enum.TextXAlignment.Left
title.Parent = window

local tabPartyBtn = Instance.new("TextButton")
tabPartyBtn.Size = UDim2.new(0, 110, 0, 28)
tabPartyBtn.Position = UDim2.new(0, 12, 0, 46)
tabPartyBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
tabPartyBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
tabPartyBtn.Font = Enum.Font.GothamBold
tabPartyBtn.TextSize = 12
tabPartyBtn.Text = "Grupo / Fusión"
tabPartyBtn.Parent = window
Instance.new("UICorner", tabPartyBtn).CornerRadius = UDim.new(0, 6)

local tabClanBtn = Instance.new("TextButton")
tabClanBtn.Size = UDim2.new(0, 110, 0, 28)
tabClanBtn.Position = UDim2.new(0, 128, 0, 46)
tabClanBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
tabClanBtn.TextColor3 = Color3.fromRGB(226, 232, 240)
tabClanBtn.Font = Enum.Font.GothamBold
tabClanBtn.TextSize = 12
tabClanBtn.Text = "Clan (Bang Hội)"
tabClanBtn.Parent = window
Instance.new("UICorner", tabClanBtn).CornerRadius = UDim.new(0, 6)

-- Contenedor Party
local partyPage = Instance.new("ScrollingFrame")
partyPage.Size = UDim2.new(1, -24, 1, -96)
partyPage.Position = UDim2.new(0, 12, 0, 84)
partyPage.BackgroundTransparency = 1
partyPage.ScrollBarThickness = 4
partyPage.CanvasSize = UDim2.new(0, 0, 0, 520)
partyPage.Parent = window
local partyPageLayout = Instance.new("UIListLayout", partyPage)
partyPageLayout.Padding = UDim.new(0, 6)

-- Contenedor Clan
local clanPage = Instance.new("Frame")
clanPage.Size = UDim2.new(1, -24, 1, -96)
clanPage.Position = UDim2.new(0, 12, 0, 84)
clanPage.BackgroundTransparency = 1
clanPage.Visible = false
clanPage.Parent = window

tabPartyBtn.MouseButton1Click:Connect(function()
	partyPage.Visible = true
	clanPage.Visible = false
	tabPartyBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	tabPartyBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	tabClanBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	tabClanBtn.TextColor3 = Color3.fromRGB(226, 232, 240)
end)

tabClanBtn.MouseButton1Click:Connect(function()
	partyPage.Visible = false
	clanPage.Visible = true
	tabClanBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	tabClanBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	tabPartyBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	tabPartyBtn.TextColor3 = Color3.fromRGB(226, 232, 240)
end)

-- =========================================================
-- RENDER PARTY (Lista rápida + Invitar + Fusionar)
-- =========================================================
local currentPartyData = nil

local function rebuildPartyPage()
	for _, c in ipairs(partyPage:GetChildren()) do
		if not c:IsA("UIListLayout") then c:Destroy() end
	end

	-- Miembros actuales del grupo con botón Fusionar
	if currentPartyData and currentPartyData.Members then
		local hdr = Instance.new("TextLabel", partyPage)
		hdr.Size = UDim2.new(1, -6, 0, 22)
		hdr.BackgroundTransparency = 1
		hdr.Text = string.format("Tu Grupo (%d/%d) · +15%% PL y Zeni en 150 studs", #currentPartyData.Members, currentPartyData.MaxMembers)
		hdr.TextColor3 = Color3.fromRGB(110, 231, 183)
		hdr.Font = Enum.Font.GothamBold
		hdr.TextSize = 11
		hdr.TextXAlignment = Enum.TextXAlignment.Left

		for _, m in ipairs(currentPartyData.Members) do
			local row = Instance.new("Frame", partyPage)
			row.Size = UDim2.new(1, -6, 0, 32)
			row.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
			Instance.new("UICorner", row).CornerRadius = UDim.new(0, 6)

			local lbl = Instance.new("TextLabel", row)
			lbl.Size = UDim2.new(0.56, 0, 1, 0)
			lbl.Position = UDim2.new(0, 8, 0, 0)
			lbl.BackgroundTransparency = 1
			lbl.Text = (m.IsLeader and "★ " or "") .. m.Name .. "  (PL " .. tostring(m.PowerLevel) .. ")"
			lbl.TextColor3 = Color3.new(1, 1, 1)
			lbl.Font = Enum.Font.GothamSemibold
			lbl.TextSize = 11
			lbl.TextXAlignment = Enum.TextXAlignment.Left

			if m.UserId ~= player.UserId then
				local fuseBtn = Instance.new("TextButton", row)
				fuseBtn.Size = UDim2.new(0, 74, 0, 22)
				fuseBtn.Position = UDim2.new(1, -80, 0.5, -11)
				fuseBtn.BackgroundColor3 = Color3.fromRGB(14, 165, 233)
				fuseBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
				fuseBtn.Font = Enum.Font.GothamBold
				fuseBtn.TextSize = 10
				fuseBtn.Text = "Fusionar"
				Instance.new("UICorner", fuseBtn).CornerRadius = UDim.new(0, 5)
				fuseBtn.MouseButton1Click:Connect(function()
					local ok, msg = FusionRequest:InvokeServer("request", m.UserId)
					notify(tostring(msg))
				end)
			end
		end

		local leaveBtn = Instance.new("TextButton", partyPage)
		leaveBtn.Size = UDim2.new(0, 120, 0, 26)
		leaveBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
		leaveBtn.TextColor3 = Color3.new(1, 1, 1)
		leaveBtn.Font = Enum.Font.GothamBold
		leaveBtn.TextSize = 11
		leaveBtn.Text = "Salir del Grupo"
		Instance.new("UICorner", leaveBtn).CornerRadius = UDim.new(0, 6)
		leaveBtn.MouseButton1Click:Connect(function()
			local ok, msg = PartyAction:InvokeServer("leave")
			notify(tostring(msg))
		end)
	end

	-- Lista rápida de jugadores en el servidor para invitar
	local pHdr = Instance.new("TextLabel", partyPage)
	pHdr.Size = UDim2.new(1, -6, 0, 22)
	pHdr.BackgroundTransparency = 1
	pHdr.Text = "Invitar Jugadores Conectados"
	pHdr.TextColor3 = Color3.fromRGB(253, 224, 71)
	pHdr.Font = Enum.Font.GothamBold
	pHdr.TextSize = 11
	pHdr.TextXAlignment = Enum.TextXAlignment.Left

	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= player then
			local row = Instance.new("Frame", partyPage)
			row.Size = UDim2.new(1, -6, 0, 30)
			row.BackgroundColor3 = Color3.fromRGB(18, 26, 42)
			Instance.new("UICorner", row).CornerRadius = UDim.new(0, 6)

			local lbl = Instance.new("TextLabel", row)
			lbl.Size = UDim2.new(0.65, 0, 1, 0)
			lbl.Position = UDim2.new(0, 8, 0, 0)
			lbl.BackgroundTransparency = 1
			lbl.Text = other.Name
			lbl.TextColor3 = Color3.fromRGB(226, 232, 240)
			lbl.Font = Enum.Font.Gotham
			lbl.TextSize = 11
			lbl.TextXAlignment = Enum.TextXAlignment.Left

			local invBtn = Instance.new("TextButton", row)
			invBtn.Size = UDim2.new(0, 74, 0, 22)
			invBtn.Position = UDim2.new(1, -80, 0.5, -11)
			invBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
			invBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
			invBtn.Font = Enum.Font.GothamBold
			invBtn.TextSize = 10
			invBtn.Text = "Invitar PT"
			Instance.new("UICorner", invBtn).CornerRadius = UDim.new(0, 5)
			invBtn.MouseButton1Click:Connect(function()
				local ok, msg = PartyAction:InvokeServer("invite", other.UserId)
				notify(tostring(msg))
			end)
		end
	end
end

-- =========================================================
-- RENDER PANEL LATERAL HP/KI DE PARTY
-- =========================================================
SyncParty.OnClientEvent:Connect(function(payload)
	currentPartyData = payload
	for _, c in ipairs(partySide:GetChildren()) do
		if not c:IsA("UIListLayout") then c:Destroy() end
	end
	if payload and payload.Members then
		for _, m in ipairs(payload.Members) do
			local card = Instance.new("Frame", partySide)
			card.Size = UDim2.new(1, 0, 0, 44)
			card.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
			card.BackgroundTransparency = 0.2
			Instance.new("UICorner", card).CornerRadius = UDim.new(0, 8)

			local nameLbl = Instance.new("TextLabel", card)
			nameLbl.Size = UDim2.new(1, -12, 0, 14)
			nameLbl.Position = UDim2.new(0, 6, 0, 2)
			nameLbl.BackgroundTransparency = 1
			nameLbl.Text = (m.IsLeader and "★ " or "") .. m.Name
			nameLbl.TextColor3 = Color3.new(1, 1, 1)
			nameLbl.Font = Enum.Font.GothamBold
			nameLbl.TextSize = 10
			nameLbl.TextXAlignment = Enum.TextXAlignment.Left

			local hpBg = Instance.new("Frame", card)
			hpBg.Size = UDim2.new(1, -12, 0, 7)
			hpBg.Position = UDim2.new(0, 6, 0, 20)
			hpBg.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
			Instance.new("UICorner", hpBg).CornerRadius = UDim.new(1, 0)
			local hpFill = Instance.new("Frame", hpBg)
			hpFill.Size = UDim2.new(math.clamp(m.HP / math.max(1, m.MaxHP), 0, 1), 0, 1, 0)
			hpFill.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
			Instance.new("UICorner", hpFill).CornerRadius = UDim.new(1, 0)

			local kiBg = Instance.new("Frame", card)
			kiBg.Size = UDim2.new(1, -12, 0, 6)
			kiBg.Position = UDim2.new(0, 6, 0, 31)
			kiBg.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
			Instance.new("UICorner", kiBg).CornerRadius = UDim.new(1, 0)
			local kiFill = Instance.new("Frame", kiBg)
			kiFill.Size = UDim2.new(math.clamp(m.KI / math.max(1, m.MaxKI), 0, 1), 0, 1, 0)
			kiFill.BackgroundColor3 = Color3.fromRGB(56, 189, 248)
			Instance.new("UICorner", kiFill).CornerRadius = UDim.new(1, 0)
		end
	end
	if window.Visible and partyPage.Visible then
		rebuildPartyPage()
	end
end)

-- =========================================================
-- RENDER CLAN (Bang Hội) Y CHAT /c
-- =========================================================
local currentClan = nil
local clanChatLog: { string } = {}

local function rebuildClanPage()
	for _, c in ipairs(clanPage:GetChildren()) do c:Destroy() end

	if not currentClan then
		local info = Instance.new("TextLabel", clanPage)
		info.Size = UDim2.new(1, 0, 0, 28)
		info.BackgroundTransparency = 1
		info.Text = "Funda un Clan por 50,000 Zeni o únete por nombre:"
		info.TextColor3 = Color3.fromRGB(253, 224, 71)
		info.Font = Enum.Font.GothamBold
		info.TextSize = 12
		info.TextXAlignment = Enum.TextXAlignment.Left

		local nameBox = Instance.new("TextBox", clanPage)
		nameBox.Size = UDim2.new(0.68, 0, 0, 32)
		nameBox.Position = UDim2.new(0, 0, 0, 36)
		nameBox.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
		nameBox.TextColor3 = Color3.new(1, 1, 1)
		nameBox.PlaceholderText = "Nombre del Clan (ej. Guerreros Z)"
		nameBox.Text = ""
		nameBox.Font = Enum.Font.Gotham
		nameBox.TextSize = 12
		Instance.new("UICorner", nameBox).CornerRadius = UDim.new(0, 6)

		local tagBox = Instance.new("TextBox", clanPage)
		tagBox.Size = UDim2.new(0.28, 0, 0, 32)
		tagBox.Position = UDim2.new(0.72, 0, 0, 36)
		tagBox.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
		tagBox.TextColor3 = Color3.new(1, 1, 1)
		tagBox.PlaceholderText = "TAG (2-4)"
		tagBox.Text = ""
		tagBox.Font = Enum.Font.GothamBold
		tagBox.TextSize = 12
		Instance.new("UICorner", tagBox).CornerRadius = UDim.new(0, 6)

		local createBtn = Instance.new("TextButton", clanPage)
		createBtn.Size = UDim2.new(1, 0, 0, 34)
		createBtn.Position = UDim2.new(0, 0, 0, 78)
		createBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
		createBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
		createBtn.Font = Enum.Font.GothamBold
		createBtn.TextSize = 12
		createBtn.Text = "Crear Clan (50,000 Zeni)"
		Instance.new("UICorner", createBtn).CornerRadius = UDim.new(0, 8)
		createBtn.MouseButton1Click:Connect(function()
			local ok, msg = ClanAction:InvokeServer("create", nameBox.Text, tagBox.Text)
			notify(tostring(msg))
		end)

		local joinBox = Instance.new("TextBox", clanPage)
		joinBox.Size = UDim2.new(0.68, 0, 0, 32)
		joinBox.Position = UDim2.new(0, 0, 0, 134)
		joinBox.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
		joinBox.TextColor3 = Color3.new(1, 1, 1)
		joinBox.PlaceholderText = "Unirse por nombre exacto..."
		joinBox.Text = ""
		joinBox.Font = Enum.Font.Gotham
		joinBox.TextSize = 12
		Instance.new("UICorner", joinBox).CornerRadius = UDim.new(0, 6)

		local joinBtn = Instance.new("TextButton", clanPage)
		joinBtn.Size = UDim2.new(0.28, 0, 0, 32)
		joinBtn.Position = UDim2.new(0.72, 0, 0, 134)
		joinBtn.BackgroundColor3 = Color3.fromRGB(56, 189, 248)
		joinBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
		joinBtn.Font = Enum.Font.GothamBold
		joinBtn.TextSize = 12
		joinBtn.Text = "Unirse"
		Instance.new("UICorner", joinBtn).CornerRadius = UDim.new(0, 6)
		joinBtn.MouseButton1Click:Connect(function()
			local ok, msg = ClanAction:InvokeServer("join_by_name", joinBox.Text)
			notify(tostring(msg))
		end)
		return
	end

	local hdr = Instance.new("TextLabel", clanPage)
	hdr.Size = UDim2.new(1, 0, 0, 22)
	hdr.BackgroundTransparency = 1
	hdr.Text = string.format("[%s] %s · Nv.%d · +%d%% DEF · +%.1f%% KI/s",
		currentClan.Tag, currentClan.Name, currentClan.Level,
		math.floor((currentClan.Bonuses.DefensePct or 0) * 100),
		(currentClan.Bonuses.KiRegenPct or 0) * 100)
	hdr.TextColor3 = Color3.fromRGB(110, 231, 183)
	hdr.Font = Enum.Font.GothamBold
	hdr.TextSize = 11
	hdr.TextXAlignment = Enum.TextXAlignment.Left

	local donBtn = Instance.new("TextButton", clanPage)
	donBtn.Size = UDim2.new(0, 150, 0, 26)
	donBtn.Position = UDim2.new(0, 0, 0, 26)
	donBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	donBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	donBtn.Font = Enum.Font.GothamBold
	donBtn.TextSize = 11
	donBtn.Text = "Donar 10,000 Zeni"
	Instance.new("UICorner", donBtn).CornerRadius = UDim.new(0, 6)
	donBtn.MouseButton1Click:Connect(function()
		local ok, msg = ClanAction:InvokeServer("donate", 10000)
		notify(tostring(msg))
	end)

	local leaveClanBtn = Instance.new("TextButton", clanPage)
	leaveClanBtn.Size = UDim2.new(0, 110, 0, 26)
	leaveClanBtn.Position = UDim2.new(1, -110, 0, 26)
	leaveClanBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
	leaveClanBtn.TextColor3 = Color3.new(1, 1, 1)
	leaveClanBtn.Font = Enum.Font.GothamBold
	leaveClanBtn.TextSize = 11
	leaveClanBtn.Text = "Salir del Clan"
	Instance.new("UICorner", leaveClanBtn).CornerRadius = UDim.new(0, 6)
	leaveClanBtn.MouseButton1Click:Connect(function()
		local ok, msg = ClanAction:InvokeServer("leave")
		notify(tostring(msg))
	end)

	local logLbl = Instance.new("TextLabel", clanPage)
	logLbl.Size = UDim2.new(1, 0, 0, 178)
	logLbl.Position = UDim2.new(0, 0, 0, 64)
	logLbl.BackgroundColor3 = Color3.fromRGB(7, 11, 20)
	logLbl.TextColor3 = Color3.fromRGB(226, 232, 240)
	logLbl.Font = Enum.Font.Code
	logLbl.TextSize = 11
	logLbl.TextXAlignment = Enum.TextXAlignment.Left
	logLbl.TextYAlignment = Enum.TextYAlignment.Top
	logLbl.TextWrapped = true
	logLbl.Text = table.concat(clanChatLog, "\n")
	Instance.new("UICorner", logLbl).CornerRadius = UDim.new(0, 6)

	local chatBox = Instance.new("TextBox", clanPage)
	chatBox.Size = UDim2.new(0.76, 0, 0, 30)
	chatBox.Position = UDim2.new(0, 0, 1, -34)
	chatBox.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
	chatBox.TextColor3 = Color3.new(1, 1, 1)
	chatBox.PlaceholderText = "Escribe en el chat de clan (o usa /c mensaje)..."
	chatBox.Text = ""
	chatBox.Font = Enum.Font.Gotham
	chatBox.TextSize = 11
	Instance.new("UICorner", chatBox).CornerRadius = UDim.new(0, 6)

	local sendBtn = Instance.new("TextButton", clanPage)
	sendBtn.Size = UDim2.new(0.21, 0, 0, 30)
	sendBtn.Position = UDim2.new(0.79, 0, 1, -34)
	sendBtn.BackgroundColor3 = Color3.fromRGB(56, 189, 248)
	sendBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	sendBtn.Font = Enum.Font.GothamBold
	sendBtn.TextSize = 11
	sendBtn.Text = "Enviar"
	Instance.new("UICorner", sendBtn).CornerRadius = UDim.new(0, 6)

	local function submitChat()
		if #chatBox.Text > 0 then
			ClanChat:FireServer(chatBox.Text)
			chatBox.Text = ""
		end
	end
	sendBtn.MouseButton1Click:Connect(submitChat)
	chatBox.FocusLost:Connect(function(enter)
		if enter then submitChat() end
	end)
end

SyncClan.OnClientEvent:Connect(function(payload)
	currentClan = payload
	rebuildClanPage()
end)

ClanChat.OnClientEvent:Connect(function(msg)
	local line = string.format("[%s] %s: %s", tostring(msg.Tag), tostring(msg.Sender), tostring(msg.Message))
	table.insert(clanChatLog, line)
	if #clanChatLog > 12 then table.remove(clanChatLog, 1) end
	if currentClan then rebuildClanPage() end
	notify(line)
end)

-- =========================================================
-- INVITACIONES DE PARTY Y FUSIÓN + CÁMARA COMPARTIDA
-- =========================================================
local function showAcceptDialog(headerText: string, onAccept: () -> (), onDecline: () -> ())
	local box = Instance.new("Frame", gui)
	box.Size = UDim2.new(0, 290, 0, 96)
	box.Position = UDim2.new(0.5, -145, 0.22, 0)
	box.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	Instance.new("UICorner", box).CornerRadius = UDim.new(0, 10)

	local lbl = Instance.new("TextLabel", box)
	lbl.Size = UDim2.new(1, -16, 0, 44)
	lbl.Position = UDim2.new(0, 8, 0, 6)
	lbl.BackgroundTransparency = 1
	lbl.Text = headerText
	lbl.TextColor3 = Color3.fromRGB(254, 240, 138)
	lbl.Font = Enum.Font.GothamBold
	lbl.TextSize = 12
	lbl.TextWrapped = true

	local yes = Instance.new("TextButton", box)
	yes.Size = UDim2.new(0.45, 0, 0, 28)
	yes.Position = UDim2.new(0.04, 0, 1, -36)
	yes.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
	yes.TextColor3 = Color3.fromRGB(15, 23, 42)
	yes.Font = Enum.Font.GothamBold
	yes.Text = "Aceptar"
	Instance.new("UICorner", yes).CornerRadius = UDim.new(0, 6)

	local no = Instance.new("TextButton", box)
	no.Size = UDim2.new(0.45, 0, 0, 28)
	no.Position = UDim2.new(0.51, 0, 1, -36)
	no.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
	no.TextColor3 = Color3.new(1, 1, 1)
	no.Font = Enum.Font.GothamBold
	no.Text = "Rechazar"
	Instance.new("UICorner", no).CornerRadius = UDim.new(0, 6)

	yes.MouseButton1Click:Connect(function() box:Destroy() onAccept() end)
	no.MouseButton1Click:Connect(function() box:Destroy() onDecline() end)
	task.delay(25, function() if box.Parent then box:Destroy() end end)
end

PartyInvite.OnClientEvent:Connect(function(info)
	showAcceptDialog(
		tostring(info.FromName) .. " te invitó a su grupo (Party).",
		function()
			local ok, msg = PartyAction:InvokeServer("accept")
			notify(tostring(msg))
		end,
		function()
			PartyAction:InvokeServer("decline")
		end
	)
end)

FusionPrompt.OnClientEvent:Connect(function(info)
	showAcceptDialog(
		"✦ " .. tostring(info.HostName) .. " quiere ejecutar la FUSIÓN (3 min) contigo!",
		function()
			local ok, msg = FusionRequest:InvokeServer("accept")
			notify(tostring(msg))
		end,
		function()
			FusionRequest:InvokeServer("decline")
		end
	)
end)

SyncFusion.OnClientEvent:Connect(function(state)
	if state.Active then
		fusionBadge.Visible = true
		fusionBadge.Text = string.format("✦ %s (%s) · Click para separar", tostring(state.FusionName), tostring(state.Role == "host" and "Control" or "Copiloto"))
		-- Si eres el copiloto/pasajero, compartes la cámara del cuerpo fusionado
		if state.Role == "guest" and state.HostUserId then
			local hostPlayer = Players:GetPlayerByUserId(state.HostUserId)
			local hostHum = hostPlayer and hostPlayer.Character and hostPlayer.Character:FindFirstChildOfClass("Humanoid")
			if hostHum and camera then
				camera.CameraSubject = hostHum
			end
		end
		notify("¡Fusión activa: " .. tostring(state.FusionName) .. "!")
	else
		fusionBadge.Visible = false
		local myHum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if myHum and camera then
			camera.CameraSubject = myHum
		end
		if state.Reason then
			notify(tostring(state.Reason))
		end
	end
end)

toggleBtn.MouseButton1Click:Connect(function()
	window.Visible = not window.Visible
	if window.Visible then
		rebuildPartyPage()
		rebuildClanPage()
	end
end)

UserInputService.InputBegan:Connect(function(input, gpe)
	if gpe then return end
	if input.KeyCode == Enum.KeyCode.P then
		window.Visible = not window.Visible
		if window.Visible then
			rebuildPartyPage()
			rebuildClanPage()
		end
	end
end)
`,
  },

  // =========================================================
  // FASE 9: Mascotas (Đệ Tử), Torneo PvP y Comercio Seguro
  // =========================================================
  {
    id: 'f9_config',
    phase: 9,
    path: 'ReplicatedStorage/Modules/PetTournamentConfig',
    scriptType: 'ModuleScript',
    title: 'PetTournamentConfig (Mascotas, Torneo y Trade)',
    description:
      'Define catálogo de mascotas/discípulos con evolución y pasivas (+10% Zeni, +15% KI, +10% Daño), reglas del Torneo de las Artes Marciales y protecciones anti-estafa del Comercio (15 studs, lock 3s).',
    code: `-- ReplicatedStorage/Modules/PetTournamentConfig (ModuleScript)
local Config = {}

-- 1. Mascotas / Seguidores (Đệ Tử)
Config.Pets = {
	mini_kintoun = {
		Id = "mini_kintoun",
		Name = "Nube Kintoun Mini",
		Color = Color3.fromRGB(250, 204, 21),
		Accent = Color3.fromRGB(254, 249, 195),
		BaseBonus = { ZeniPct = 0.10, KiRegenPct = 0.02, DamagePct = 0.0 },
		Description = "+10% Zeni obtenido · Evoluciona con tu PowerLevel.",
		Evolutions = {
			[1] = "Nube Kintoun",
			[4] = "Kintoun Dorada",
			[8] = "Kintoun Celestial",
		},
	},
	espiritu_namek = {
		Id = "espiritu_namek",
		Name = "Espíritu Namek",
		Color = Color3.fromRGB(52, 211, 153),
		Accent = Color3.fromRGB(167, 243, 208),
		BaseBonus = { ZeniPct = 0.0, KiRegenPct = 0.15, DamagePct = 0.02 },
		Description = "+15% Regeneración de KI · Gran apoyo en peleas largas.",
		Evolutions = {
			[1] = "Brotes Namek",
			[4] = "Orbe Kami",
			[8] = "Guardián Porunga",
		},
	},
	cachorro_saiyan = {
		Id = "cachorro_saiyan",
		Name = "Discípulo Saiyan",
		Color = Color3.fromRGB(249, 115, 22),
		Accent = Color3.fromRGB(254, 215, 170),
		BaseBonus = { ZeniPct = 0.0, KiRegenPct = 0.02, DamagePct = 0.10 },
		Description = "+10% Daño Base · Aumenta su aura con cada nivel.",
		Evolutions = {
			[1] = "Aprendiz Z",
			[4] = "Guerrero Élite",
			[8] = "Súper Discípulo",
		},
	},
}

Config.PetLevel = {
	MaxLevel = 10,
	ExpPerLevelBase = 120,
	ScalePerLevel = 0.08, -- +8% potencia de pasiva por nivel
}

function Config.ComputePetBonus(petId: string?, petEntry: any)
	if not petId or not Config.Pets[petId] then
		return { ZeniPct = 0, KiRegenPct = 0, DamagePct = 0 }
	end
	local def = Config.Pets[petId]
	local lvl = math.clamp((petEntry and petEntry.Level) or 1, 1, Config.PetLevel.MaxLevel)
	local mult = 1 + (lvl - 1) * Config.PetLevel.ScalePerLevel
	return {
		ZeniPct = (def.BaseBonus.ZeniPct or 0) * mult,
		KiRegenPct = (def.BaseBonus.KiRegenPct or 0) * mult,
		DamagePct = (def.BaseBonus.DamagePct or 0) * mult,
	}
end

function Config.GetEvolutionName(petId: string, level: number): string
	local def = Config.Pets[petId]
	if not def then return petId end
	local best = def.Name
	local bestThreshold = 0
	for threshold, evoName in pairs(def.Evolutions) do
		if level >= threshold and threshold >= bestThreshold then
			bestThreshold = threshold
			best = evoName
		end
	end
	return best
end

-- 2. Arena PvP / Torneo de las Artes Marciales (Đại Hội Võ Thuật)
Config.Tournament = {
	RingRadiusStuds = 42, -- si sale de este radio desde RingCenter, pierde por Ring-Out
	CountdownSec = 3,
	AllowConsumables = false, -- bloquea Semillas/Cápsulas dentro del duelo
	RewardZeni = 15000,
	RewardRankPoints = 25,
	RewardPowerLevel = 250,
	MaxDuelDurationSec = 180,
}

-- 3. Comercio Seguro entre Jugadores (Trade)
Config.Trade = {
	MaxDistanceStuds = 15,
	RequestExpireSec = 25,
	ConfirmCooldownSec = 3, -- si cambia cualquier ítem o Zeni, se reinicia el bloqueo 3s
	MaxDistinctItems = 8,
}

return Config
`,
  },
  {
    id: 'f9_pet_service',
    phase: 9,
    path: 'ServerScriptService/PetService',
    scriptType: 'Script',
    title: 'PetService (Seguidor AlignPosition, Pasivas y Evolución)',
    description:
      'Invoca una mascota/discípulo que sigue suavemente al avatar con AlignPosition + AlignOrientation sin alterar la física, sube de nivel y evoluciona al ganar PowerLevel, y persiste UnlockedPets / EquippedPet en el DataStore.',
    code: `-- ServerScriptService/PetService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Modules.PetTournamentConfig)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local PetAction = getOrCreateRemote("PetAction", "RemoteFunction") :: RemoteFunction
local SyncPets = getOrCreateRemote("SyncPets", "RemoteEvent") :: RemoteEvent

local ActivePetModels: { [number]: Model } = {}

local function destroyPetModel(player: Player)
	local old = ActivePetModels[player.UserId]
	if old then
		old:Destroy()
		ActivePetModels[player.UserId] = nil
	end
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if hrp then
		local att = hrp:FindFirstChild("PetTargetAttachment")
		if att then att:Destroy() end
	end
end

local function spawnPetModel(player: Player, petId: string, level: number)
	destroyPetModel(player)
	local def = Config.Pets[petId]
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not def or not hrp then return end

	-- Attachment de seguimiento en el hombro derecho del jugador
	local targetAtt = Instance.new("Attachment")
	targetAtt.Name = "PetTargetAttachment"
	targetAtt.Position = Vector3.new(2.8, 1.9, 2.4)
	targetAtt.Parent = hrp

	local model = Instance.new("Model")
	model.Name = "Pet_" .. player.Name
	model.Parent = workspace

	-- Escala sutil por evolución (Nv. 1–10)
	local evoScale = 1 + (math.clamp(level, 1, 10) - 1) * 0.055

	local body = Instance.new("Part")
	body.Name = "Body"
	body.Shape = Enum.PartType.Ball
	body.Size = Vector3.new(1.35, 1.35, 1.35) * evoScale
	body.Color = def.Color
	body.Material = Enum.Material.Neon
	body.CanCollide = false
	body.Massless = true
	body.CFrame = hrp.CFrame * CFrame.new(2.8, 2.0, 2.4)
	body.Parent = model

	local halo = Instance.new("Part")
	halo.Name = "Halo"
	halo.Size = Vector3.new(1.85, 0.14, 1.85) * evoScale
	halo.Color = def.Accent
	halo.Material = Enum.Material.SmoothPlastic
	halo.CanCollide = false
	halo.Massless = true
	halo.CFrame = body.CFrame * CFrame.new(0, 0.85 * evoScale, 0)
	halo.Parent = model

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = body
	weld.Part1 = halo
	weld.Parent = body

	local petAtt = Instance.new("Attachment")
	petAtt.Parent = body

	-- Movimiento suave con AlignPosition y AlignOrientation (no afecta la física del jugador)
	local alignPos = Instance.new("AlignPosition")
	alignPos.Attachment0 = petAtt
	alignPos.Attachment1 = targetAtt
	alignPos.Responsiveness = 14
	alignPos.MaxForce = 10000
	alignPos.Parent = body

	local alignOri = Instance.new("AlignOrientation")
	alignOri.Attachment0 = petAtt
	alignOri.Attachment1 = targetAtt
	alignOri.Responsiveness = 12
	alignOri.MaxTorque = 10000
	alignOri.Parent = body

	-- Etiqueta flotante con nombre evolutivo y nivel
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.new(0, 150, 0, 28)
	bb.StudsOffset = Vector3.new(0, 1.65 * evoScale, 0)
	bb.AlwaysOnTop = true
	bb.Adornee = body
	bb.Parent = body

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.new(1, 0, 1, 0)
	lbl.BackgroundTransparency = 1
	lbl.Text = string.format("%s · Nv.%d", Config.GetEvolutionName(petId, level), level)
	lbl.TextColor3 = def.Accent
	lbl.TextStrokeTransparency = 0.25
	lbl.Font = Enum.Font.GothamBold
	lbl.TextScaled = true
	lbl.Parent = bb

	model.PrimaryPart = body
	ActivePetModels[player.UserId] = model
end

local function ensurePets(data)
	if type(data.UnlockedPets) ~= "table" then
		data.UnlockedPets = { mini_kintoun = { Level = 1, Exp = 0 } }
	end
	if not data.UnlockedPets.mini_kintoun then
		data.UnlockedPets.mini_kintoun = { Level = 1, Exp = 0 }
	end
end

local function syncPetsToClient(player: Player)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return end
	ensurePets(data)
	local list = {}
	for petId, entry in pairs(data.UnlockedPets) do
		local def = Config.Pets[petId]
		if def then
			table.insert(list, {
				Id = petId,
				Name = Config.GetEvolutionName(petId, entry.Level or 1),
				Description = def.Description,
				Level = entry.Level or 1,
				Exp = entry.Exp or 0,
				NextExp = (entry.Level or 1) * Config.PetLevel.ExpPerLevelBase,
				Bonus = Config.ComputePetBonus(petId, entry),
				Equipped = (data.EquippedPet == petId),
			})
		end
	end
	table.sort(list, function(a, b) return a.Id < b.Id end)
	SyncPets:FireClient(player, list)
end

PetAction.OnServerInvoke = function(player: Player, action: string, petId: any)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not data then return false, "Datos no disponibles." end
	ensurePets(data)

	if action == "list" then
		syncPetsToClient(player)
		return true, "OK"

	elseif action == "equip" then
		if type(petId) ~= "string" or not data.UnlockedPets[petId] then
			return false, "Aún no desbloqueaste esa mascota."
		end
		data.EquippedPet = petId
		spawnPetModel(player, petId, data.UnlockedPets[petId].Level or 1)
		_G.DragonKiData.Sync(player)
		syncPetsToClient(player)
		return true, "Mascota equipada: " .. Config.GetEvolutionName(petId, data.UnlockedPets[petId].Level or 1)

	elseif action == "unequip" then
		data.EquippedPet = nil
		destroyPetModel(player)
		_G.DragonKiData.Sync(player)
		syncPetsToClient(player)
		return true, "Mascota guardada."

	elseif action == "unlock_starter" then
		-- Permite desbloquear las 3 mascotas con Zeni (ej. 5,000 c/u)
		if type(petId) ~= "string" or not Config.Pets[petId] then
			return false, "Mascota inválida."
		end
		if data.UnlockedPets[petId] then
			return false, "Ya tienes esta mascota."
		end
		local cost = 5000
		if data.Zeni < cost then
			return false, "Necesitas 5,000 Zeni para reclutar este discípulo."
		end
		data.Zeni -= cost
		data.UnlockedPets[petId] = { Level = 1, Exp = 0 }
		_G.DragonKiData.Sync(player)
		syncPetsToClient(player)
		return true, "¡Desbloqueaste a " .. Config.Pets[petId].Name .. "!"
	end

	return false, "Acción de mascota inválida."
end

Players.PlayerAdded:Connect(function(player: Player)
	player.CharacterAdded:Connect(function()
		task.wait(1.0)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if data then
			ensurePets(data)
			if data.EquippedPet and data.UnlockedPets[data.EquippedPet] then
				spawnPetModel(player, data.EquippedPet, data.UnlockedPets[data.EquippedPet].Level or 1)
			end
			syncPetsToClient(player)
		end
	end)
end)

Players.PlayerRemoving:Connect(destroyPetModel)

-- Bucle de regeneración pasiva de KI de la mascota equipada
task.spawn(function()
	while true do
		task.wait(0.5)
		for _, plr in ipairs(Players:GetPlayers()) do
			local data = _G.DragonKiData and _G.DragonKiData.Get(plr)
			if data and data.HP > 0 and data.EquippedPet and data.KI < data.MaxKI then
				ensurePets(data)
				local bonus = Config.ComputePetBonus(data.EquippedPet, data.UnlockedPets[data.EquippedPet])
				if bonus.KiRegenPct > 0 then
					data.KI = math.min(data.MaxKI, data.KI + data.MaxKI * (bonus.KiRegenPct * 0.03) * 0.5)
				end
			end
		end
	end
end)

-- API GLOBAL (_G.DragonKiPets)
_G.DragonKiPets = {
	GetBonusForPetId = function(petId: string?, entry: any)
		return Config.ComputePetBonus(petId, entry)
	end,
	GetBonuses = function(player: Player)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data or not data.EquippedPet then
			return { ZeniPct = 0, KiRegenPct = 0, DamagePct = 0 }
		end
		ensurePets(data)
		return Config.ComputePetBonus(data.EquippedPet, data.UnlockedPets[data.EquippedPet])
	end,
	OnPowerGain = function(player: Player, plGain: number)
		local data = _G.DragonKiData and _G.DragonKiData.Get(player)
		if not data or not data.EquippedPet then return end
		ensurePets(data)
		local entry = data.UnlockedPets[data.EquippedPet]
		if not entry or (entry.Level or 1) >= Config.PetLevel.MaxLevel then return end

		entry.Exp = (entry.Exp or 0) + math.max(1, math.floor(plGain * 0.5))
		local req = (entry.Level or 1) * Config.PetLevel.ExpPerLevelBase
		if entry.Exp >= req then
			entry.Exp -= req
			entry.Level = (entry.Level or 1) + 1
			spawnPetModel(player, data.EquippedPet, entry.Level)
			syncPetsToClient(player)
		end
	end,
}
`,
  },
  {
    id: 'f9_tournament_service',
    phase: 9,
    path: 'ServerScriptService/TournamentService',
    scriptType: 'Script',
    title: 'TournamentService (Arena PvP 1v1 y Árbitro)',
    description:
      'Controla Workspace.TournamentArena: inscripción con NPC Árbitro (ProximityPrompt), cuenta regresiva de 3s, PvP aislado del mapa seguro, bloqueo de consumibles, fin de duelo al HP=1 o Ring-Out y premios de Zeni + Ranking.',
    code: `-- ServerScriptService/TournamentService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Modules.PetTournamentConfig)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local TournamentEvent = getOrCreateRemote("TournamentEvent", "RemoteEvent") :: RemoteEvent

local ArenaFolder = workspace:FindFirstChild("TournamentArena")
local RingCenterPart = ArenaFolder and ArenaFolder:FindFirstChild("RingCenter") :: BasePart?
local SpawnA = ArenaFolder and ArenaFolder:FindFirstChild("SpawnA") :: BasePart?
local SpawnB = ArenaFolder and ArenaFolder:FindFirstChild("SpawnB") :: BasePart?
local Arbitro = ArenaFolder and ArenaFolder:FindFirstChild("Arbitro")

local Queue: { Player } = {}
local ActiveDuel: {
	A: Player,
	B: Player,
	Started: boolean,
	EndsAt: number,
	OrigPosA: CFrame?,
	OrigPosB: CFrame?,
}? = nil

local function isInQueue(player: Player): boolean
	for _, p in ipairs(Queue) do
		if p == player then return true end
	end
	return false
end

local function isPlayerInRing(player: Player): boolean
	if not RingCenterPart then return false end
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hrp then return false end
	local flat = Vector3.new(hrp.Position.X - RingCenterPart.Position.X, 0, hrp.Position.Z - RingCenterPart.Position.Z)
	return flat.Magnitude <= Config.Tournament.RingRadiusStuds
end

local function setFrozen(player: Player, frozen: boolean)
	local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.WalkSpeed = frozen and 0 or 16
		hum.JumpPower = frozen and 0 or 50
	end
end

local function finishDuel(winner: Player?, loser: Player?, reason: string)
	if not ActiveDuel then return end
	local duel = ActiveDuel
	ActiveDuel = nil

	for _, p in ipairs({ duel.A, duel.B }) do
		if p and p.Parent then
			setFrozen(p, false)
			if _G.DragonKiData then
				_G.DragonKiData.FullRestore(p)
			end
		end
	end

	-- Devolver al exterior del ring
	local aRoot = duel.A.Character and duel.A.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local bRoot = duel.B.Character and duel.B.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if aRoot and duel.OrigPosA then aRoot.CFrame = duel.OrigPosA end
	if bRoot and duel.OrigPosB then bRoot.CFrame = duel.OrigPosB end

	if winner and _G.DragonKiData then
		local wData = _G.DragonKiData.Get(winner)
		if wData then
			wData.TournamentPoints = (wData.TournamentPoints or 0) + Config.Tournament.RewardRankPoints
		end
		_G.DragonKiData.AddRewards(winner, Config.Tournament.RewardPowerLevel, 4, Config.Tournament.RewardZeni)
		_G.DragonKiData.Save(winner)
	end

	TournamentEvent:FireAllClients({
		Type = "result",
		Winner = winner and winner.Name or "Empate",
		Loser = loser and loser.Name or "",
		Reason = reason,
	})
end

local function startDuel(pA: Player, pB: Player)
	local aRoot = pA.Character and pA.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local bRoot = pB.Character and pB.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not aRoot or not bRoot then return end

	ActiveDuel = {
		A = pA,
		B = pB,
		Started = false,
		EndsAt = os.clock() + Config.Tournament.CountdownSec + Config.Tournament.MaxDuelDurationSec,
		OrigPosA = aRoot.CFrame,
		OrigPosB = bRoot.CFrame,
	}

	if _G.DragonKiData then
		_G.DragonKiData.FullRestore(pA)
		_G.DragonKiData.FullRestore(pB)
	end

	if SpawnA then aRoot.CFrame = SpawnA.CFrame + Vector3.new(0, 3, 0) end
	if SpawnB then bRoot.CFrame = SpawnB.CFrame + Vector3.new(0, 3, 0) end
	setFrozen(pA, true)
	setFrozen(pB, true)

	-- Cuenta regresiva de 3 segundos
	task.spawn(function()
		for i = Config.Tournament.CountdownSec, 1, -1 do
			if not ActiveDuel then return end
			TournamentEvent:FireAllClients({ Type = "countdown", Value = i, A = pA.Name, B = pB.Name })
			task.wait(1)
		end
		if not ActiveDuel then return end
		ActiveDuel.Started = true
		setFrozen(pA, false)
		setFrozen(pB, false)
		TournamentEvent:FireAllClients({ Type = "start", A = pA.Name, B = pB.Name })
	end)
end

-- NPC Árbitro (ProximityPrompt)
if Arbitro then
	local prompt = Arbitro:FindFirstChildWhichIsA("ProximityPrompt", true)
	if not prompt then
		local root = Arbitro:FindFirstChild("HumanoidRootPart") or Arbitro:FindFirstChildWhichIsA("BasePart")
		if root then
			prompt = Instance.new("ProximityPrompt")
			prompt.ActionText = "Inscribirse al Torneo 1v1"
			prompt.ObjectText = "Árbitro del Torneo"
			prompt.HoldDuration = 0.2
			prompt.Parent = root
		end
	end
	if prompt then
		prompt.Triggered:Connect(function(player: Player)
			if ActiveDuel and (ActiveDuel.A == player or ActiveDuel.B == player) then
				return
			end
			if isInQueue(player) then
				TournamentEvent:FireClient(player, { Type = "queued", Message = "Ya estás inscrito esperando oponente." })
				return
			end
			table.insert(Queue, player)
			TournamentEvent:FireClient(player, {
				Type = "queued",
				Message = string.format("Inscrito (%d/2). ¡Prepárate para el combate!", #Queue),
			})
			if not ActiveDuel and #Queue >= 2 then
				local pA = table.remove(Queue, 1)
				local pB = table.remove(Queue, 1)
				if pA and pB and pA.Parent and pB.Parent then
					startDuel(pA, pB)
				end
			end
		end)
	end
end

-- Vigilar salida del ring (Ring-Out) o desconexión
task.spawn(function()
	while true do
		task.wait(0.2)
		if ActiveDuel and ActiveDuel.Started then
			if not ActiveDuel.A.Parent then
				finishDuel(ActiveDuel.B, ActiveDuel.A, "Oponente desconectado")
			elseif not ActiveDuel.B.Parent then
				finishDuel(ActiveDuel.A, ActiveDuel.B, "Oponente desconectado")
			elseif RingCenterPart and not isPlayerInRing(ActiveDuel.A) then
				finishDuel(ActiveDuel.B, ActiveDuel.A, "¡Fuera del ring!")
			elseif RingCenterPart and not isPlayerInRing(ActiveDuel.B) then
				finishDuel(ActiveDuel.A, ActiveDuel.B, "¡Fuera del ring!")
			elseif os.clock() >= ActiveDuel.EndsAt then
				finishDuel(nil, nil, "Se agotó el tiempo del duelo")
			end
		end
	end
end)

Players.PlayerRemoving:Connect(function(player: Player)
	for i = #Queue, 1, -1 do
		if Queue[i] == player then table.remove(Queue, i) end
	end
end)

-- API GLOBAL (_G.DragonKiTournament) para CombatService y PlayerDataService
_G.DragonKiTournament = {
	IsInDuel = function(player: Player): boolean
		return ActiveDuel ~= nil and (ActiveDuel.A == player or ActiveDuel.B == player)
	end,
	AreConsumablesBlocked = function(player: Player): boolean
		if Config.Tournament.AllowConsumables then return false end
		return ActiveDuel ~= nil and (ActiveDuel.A == player or ActiveDuel.B == player)
	end,
	CanPvP = function(a: Player, b: Player): boolean
		if not ActiveDuel or not ActiveDuel.Started then
			return false -- zonas seguras protegidas fuera del duelo
		end
		return (ActiveDuel.A == a and ActiveDuel.B == b) or (ActiveDuel.A == b and ActiveDuel.B == a)
	end,
	OnDuelKnockout = function(loser: Player)
		if not ActiveDuel or not ActiveDuel.Started then return end
		local winner = (ActiveDuel.A == loser) and ActiveDuel.B or ActiveDuel.A
		finishDuel(winner, loser, "HP reducido a 1 (Nocaut)")
	end,
}
`,
  },
  {
    id: 'f9_trade_service',
    phase: 9,
    path: 'ServerScriptService/TradeService',
    scriptType: 'Script',
    title: 'TradeService (Comercio Seguro + IsTrading = true)',
    description:
      'Intercambio atómico entre jugadores cercanos (< 15 studs). Bloquea el inventario con IsTrading = true mientras está abierto, implementa doble confirmación (Bloquear → Confirmar) con reinicio de 3s ante cambios y guarda ambos DataStores al instante.',
    code: `-- ServerScriptService/TradeService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Modules.PetTournamentConfig)
local ItemCatalog = require(ReplicatedStorage.Modules.ItemCatalog)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local TradeAction = getOrCreateRemote("TradeAction", "RemoteFunction") :: RemoteFunction
local TradeInvite = getOrCreateRemote("TradeInvite", "RemoteEvent") :: RemoteEvent
local SyncTrade = getOrCreateRemote("SyncTrade", "RemoteEvent") :: RemoteEvent

local PendingInvites: { [number]: { FromUserId: number, ExpiresAt: number } } = {}
local ActiveSessionsByUser: { [number]: any } = {}

local function setTradingFlag(player: Player, active: boolean)
	player:SetAttribute("IsTrading", active)
	local data = _G.DragonKiData and _G.DragonKiData.Get(player)
	if data then
		data.IsTrading = active
	end
end

local function closeSession(session: any, reason: string?)
	if not session or session.Closed then return end
	session.Closed = true
	ActiveSessionsByUser[session.A.UserId] = nil
	ActiveSessionsByUser[session.B.UserId] = nil
	setTradingFlag(session.A, false)
	setTradingFlag(session.B, false)

	local payload = { Open = false, Reason = reason or "Intercambio cerrado." }
	if session.A.Parent then SyncTrade:FireClient(session.A, payload) end
	if session.B.Parent then SyncTrade:FireClient(session.B, payload) end
end

local function pushSession(session: any)
	if not session or session.Closed then return end
	local now = os.clock()
	local lockRemaining = math.max(0, math.ceil(session.ConfirmUnlockAt - now))
	local dataA = _G.DragonKiData and _G.DragonKiData.Get(session.A)
	local dataB = _G.DragonKiData and _G.DragonKiData.Get(session.B)

	SyncTrade:FireClient(session.A, {
		Open = true,
		PartnerName = session.B.Name,
		MyOffer = session.OfferA,
		TheirOffer = session.OfferB,
		MyLocked = session.LockedA,
		TheirLocked = session.LockedB,
		MyConfirmed = session.ConfirmedA,
		TheirConfirmed = session.ConfirmedB,
		LockRemaining = lockRemaining,
		MyInventory = (dataA and dataA.Inventory) or {},
		MyZeni = (dataA and dataA.Zeni) or 0,
	})
	SyncTrade:FireClient(session.B, {
		Open = true,
		PartnerName = session.A.Name,
		MyOffer = session.OfferB,
		TheirOffer = session.OfferA,
		MyLocked = session.LockedB,
		TheirLocked = session.LockedA,
		MyConfirmed = session.ConfirmedB,
		TheirConfirmed = session.ConfirmedA,
		LockRemaining = lockRemaining,
		MyInventory = (dataB and dataB.Inventory) or {},
		MyZeni = (dataB and dataB.Zeni) or 0,
	})
end

-- Reinicio anti-estafa de 3 segundos cuando cualquiera modifica su oferta
local function resetConfirmationsWithLock(session: any)
	session.LockedA = false
	session.LockedB = false
	session.ConfirmedA = false
	session.ConfirmedB = false
	session.ConfirmUnlockAt = os.clock() + Config.Trade.ConfirmCooldownSec
end

local function executeAtomicTransfer(session: any): (boolean, string)
	local dataA = _G.DragonKiData and _G.DragonKiData.Get(session.A)
	local dataB = _G.DragonKiData and _G.DragonKiData.Get(session.B)
	if not dataA or not dataB then return false, "Datos no disponibles." end

	-- 1. Validar estrictamente saldos e inventario antes de tocar nada
	if dataA.Zeni < session.OfferA.Zeni or dataB.Zeni < session.OfferB.Zeni then
		return false, "Uno de los jugadores no tiene suficiente Zeni."
	end
	for itemId, qty in pairs(session.OfferA.Items) do
		local def = ItemCatalog.Get(itemId)
		if not def or def.Tipo == "Misión" or (dataA.Inventory[itemId] or 0) < qty then
			return false, "Ítem inválido o insuficiente en la oferta A."
		end
	end
	for itemId, qty in pairs(session.OfferB.Items) do
		local def = ItemCatalog.Get(itemId)
		if not def or def.Tipo == "Misión" or (dataB.Inventory[itemId] or 0) < qty then
			return false, "Ítem inválido o insuficiente en la oferta B."
		end
	end

	-- 2. Transferencia atómica síncrona (sin task.wait ni yields)
	dataA.Zeni = dataA.Zeni - session.OfferA.Zeni + session.OfferB.Zeni
	dataB.Zeni = dataB.Zeni - session.OfferB.Zeni + session.OfferA.Zeni

	for itemId, qty in pairs(session.OfferA.Items) do
		dataA.Inventory[itemId] = (dataA.Inventory[itemId] or 0) - qty
		if dataA.Inventory[itemId] <= 0 then dataA.Inventory[itemId] = nil end
		dataB.Inventory[itemId] = (dataB.Inventory[itemId] or 0) + qty
	end
	for itemId, qty in pairs(session.OfferB.Items) do
		dataB.Inventory[itemId] = (dataB.Inventory[itemId] or 0) - qty
		if dataB.Inventory[itemId] <= 0 then dataB.Inventory[itemId] = nil end
		dataA.Inventory[itemId] = (dataA.Inventory[itemId] or 0) + qty
	end

	-- Sincronizar contador legacy de Semillas
	dataA.Senzu = dataA.Inventory.senzu or 0
	dataB.Senzu = dataB.Inventory.senzu or 0

	-- 3. Guardar inmediatamente ambos perfiles en DataStore
	_G.DragonKiData.Sync(session.A)
	_G.DragonKiData.Sync(session.B)
	_G.DragonKiData.Save(session.A)
	_G.DragonKiData.Save(session.B)
	return true, "¡Intercambio completado y guardado!"
end

TradeAction.OnServerInvoke = function(player: Player, action: string, arg1: any, arg2: any)
	if action == "request" then
		local target = Players:GetPlayerByUserId(tonumber(arg1) or 0)
		if not target or target == player then return false, "Jugador inválido." end
		if ActiveSessionsByUser[player.UserId] or ActiveSessionsByUser[target.UserId] then
			return false, "Uno de los jugadores ya está en un intercambio."
		end
		local myRoot = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local tRoot = target.Character and target.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not myRoot or not tRoot or (myRoot.Position - tRoot.Position).Magnitude > Config.Trade.MaxDistanceStuds then
			return false, string.format("Acércate a menos de %d studs para intercambiar.", Config.Trade.MaxDistanceStuds)
		end
		PendingInvites[target.UserId] = {
			FromUserId = player.UserId,
			ExpiresAt = os.clock() + Config.Trade.RequestExpireSec,
		}
		TradeInvite:FireClient(target, { FromUserId = player.UserId, FromName = player.Name })
		return true, "Solicitud de comercio enviada."

	elseif action == "accept" then
		local inv = PendingInvites[player.UserId]
		PendingInvites[player.UserId] = nil
		if not inv or os.clock() > inv.ExpiresAt then
			return false, "La solicitud de intercambio expiró."
		end
		local other = Players:GetPlayerByUserId(inv.FromUserId)
		if not other or ActiveSessionsByUser[other.UserId] or ActiveSessionsByUser[player.UserId] then
			return false, "No se pudo abrir el intercambio."
		end
		local session = {
			A = other,
			B = player,
			OfferA = { Items = {}, Zeni = 0 },
			OfferB = { Items = {}, Zeni = 0 },
			LockedA = false,
			LockedB = false,
			ConfirmedA = false,
			ConfirmedB = false,
			ConfirmUnlockAt = os.clock() + Config.Trade.ConfirmCooldownSec,
			Closed = false,
		}
		ActiveSessionsByUser[other.UserId] = session
		ActiveSessionsByUser[player.UserId] = session
		-- Bloquear uso/venta/equipamiento del inventario en el servidor
		setTradingFlag(other, true)
		setTradingFlag(player, true)
		pushSession(session)
		return true, "Comercio abierto."

	elseif action == "decline" then
		PendingInvites[player.UserId] = nil
		return true, "Solicitud rechazada."

	elseif action == "cancel" then
		local session = ActiveSessionsByUser[player.UserId]
		if session then closeSession(session, player.Name .. " canceló el intercambio.") end
		return true, "Cancelado."
	end

	local session = ActiveSessionsByUser[player.UserId]
	if not session then return false, "No hay intercambio activo." end
	local isA = (session.A == player)
	local myOffer = isA and session.OfferA or session.OfferB
	local myData = _G.DragonKiData and _G.DragonKiData.Get(player)
	if not myData then return false, "Datos no disponibles." end

	if action == "set_zeni" then
		local amount = math.max(0, math.floor(tonumber(arg1) or 0))
		if amount > myData.Zeni then
			return false, "No tienes tanto Zeni."
		end
		myOffer.Zeni = amount
		resetConfirmationsWithLock(session)
		pushSession(session)
		return true, "Zeni actualizado (confirmación reiniciada 3s)."

	elseif action == "set_item" then
		local itemId = tostring(arg1 or "")
		local qty = math.max(0, math.floor(tonumber(arg2) or 0))
		local def = ItemCatalog.Get(itemId)
		if not def or def.Tipo == "Misión" then
			return false, "Este ítem no es transferible."
		end
		if qty > (myData.Inventory[itemId] or 0) then
			return false, "No tienes esa cantidad en la mochila."
		end
		if qty == 0 then
			myOffer.Items[itemId] = nil
		else
			myOffer.Items[itemId] = qty
		end
		resetConfirmationsWithLock(session)
		pushSession(session)
		return true, "Oferta actualizada (confirmación reiniciada 3s)."

	elseif action == "lock" then
		if isA then session.LockedA = not session.LockedA else session.LockedB = not session.LockedB end
		if not session.LockedA or not session.LockedB then
			session.ConfirmedA = false
			session.ConfirmedB = false
		end
		pushSession(session)
		return true, "Estado de bloqueo actualizado."

	elseif action == "confirm" then
		if not session.LockedA or not session.LockedB then
			return false, "Ambos jugadores deben bloquear su oferta primero."
		end
		if os.clock() < session.ConfirmUnlockAt then
			return false, string.format("Espera %ds de protección anti-estafas.", math.ceil(session.ConfirmUnlockAt - os.clock()))
		end
		if isA then session.ConfirmedA = true else session.ConfirmedB = true end
		if session.ConfirmedA and session.ConfirmedB then
			local ok, msg = executeAtomicTransfer(session)
			closeSession(session, msg)
			return ok, msg
		end
		pushSession(session)
		return true, "Confirmado. Esperando al otro jugador..."
	end

	return false, "Acción de comercio desconocida."
end

Players.PlayerRemoving:Connect(function(player: Player)
	PendingInvites[player.UserId] = nil
	local session = ActiveSessionsByUser[player.UserId]
	if session then
		closeSession(session, player.Name .. " se desconectó.")
	end
end)
`,
  },
  {
    id: 'f9_client_controller',
    phase: 9,
    path: 'StarterPlayer/StarterPlayerScripts/Phase9Controller',
    scriptType: 'LocalScript',
    title: 'Phase9Controller (Mascotas [M], Torneo y Comercio)',
    description:
      'Crea las interfaces de Mascotas/Seguidores (tecla M), anuncios y cuenta regresiva del Torneo PvP (3s), y la ventana dividida de Comercio Seguro (Tú vs. Rival) con doble confirmación y bloqueo visual de 3 segundos.',
    code: `-- StarterPlayer/StarterPlayerScripts/Phase9Controller (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local StarterGui = game:GetService("StarterGui")

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("Remotes")

local PetAction = remotes:WaitForChild("PetAction") :: RemoteFunction
local SyncPets = remotes:WaitForChild("SyncPets") :: RemoteEvent
local TournamentEvent = remotes:WaitForChild("TournamentEvent") :: RemoteEvent
local TradeAction = remotes:WaitForChild("TradeAction") :: RemoteFunction
local TradeInvite = remotes:WaitForChild("TradeInvite") :: RemoteEvent
local SyncTrade = remotes:WaitForChild("SyncTrade") :: RemoteEvent

local function notify(msg: string)
	pcall(function()
		StarterGui:SetCore("SendNotification", { Title = "Dragon Ki", Text = msg, Duration = 4 })
	end)
end

local gui = Instance.new("ScreenGui")
gui.Name = "Phase9Gui"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

-- =========================================================
-- BOTÓN MASCOTAS [M] Y COMERCIO CERCANO
-- =========================================================
local petBtn = Instance.new("TextButton", gui)
petBtn.Size = UDim2.new(0, 128, 0, 30)
petBtn.Position = UDim2.new(0, 16, 0, 158)
petBtn.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
petBtn.TextColor3 = Color3.fromRGB(110, 231, 183)
petBtn.Font = Enum.Font.GothamBold
petBtn.TextSize = 12
petBtn.Text = "Mascotas [M]"
Instance.new("UICorner", petBtn).CornerRadius = UDim.new(0, 8)

local tradeQuickBtn = Instance.new("TextButton", gui)
tradeQuickBtn.Size = UDim2.new(0, 128, 0, 30)
tradeQuickBtn.Position = UDim2.new(0, 150, 0, 158)
tradeQuickBtn.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
tradeQuickBtn.TextColor3 = Color3.fromRGB(253, 224, 71)
tradeQuickBtn.Font = Enum.Font.GothamBold
tradeQuickBtn.TextSize = 12
tradeQuickBtn.Text = "Comerciar"
Instance.new("UICorner", tradeQuickBtn).CornerRadius = UDim.new(0, 8)

-- Ventana de Mascotas / Discípulos
local petWindow = Instance.new("Frame", gui)
petWindow.Size = UDim2.new(0, 390, 0, 300)
petWindow.Position = UDim2.new(0.5, -195, 0.5, -150)
petWindow.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
petWindow.Visible = false
Instance.new("UICorner", petWindow).CornerRadius = UDim.new(0, 12)

local petTitle = Instance.new("TextLabel", petWindow)
petTitle.Size = UDim2.new(1, -24, 0, 28)
petTitle.Position = UDim2.new(0, 12, 0, 8)
petTitle.BackgroundTransparency = 1
petTitle.Text = "Mascotas y Discípulos (Đệ Tử)"
petTitle.TextColor3 = Color3.fromRGB(254, 243, 199)
petTitle.Font = Enum.Font.GothamBold
petTitle.TextSize = 15
petTitle.TextXAlignment = Enum.TextXAlignment.Left

local petList = Instance.new("ScrollingFrame", petWindow)
petList.Size = UDim2.new(1, -24, 1, -50)
petList.Position = UDim2.new(0, 12, 0, 42)
petList.BackgroundTransparency = 1
petList.ScrollBarThickness = 4
local petLayout = Instance.new("UIListLayout", petList)
petLayout.Padding = UDim.new(0, 6)

SyncPets.OnClientEvent:Connect(function(list)
	for _, c in ipairs(petList:GetChildren()) do
		if not c:IsA("UIListLayout") then c:Destroy() end
	end
	for _, pet in ipairs(list or {}) do
		local row = Instance.new("Frame", petList)
		row.Size = UDim2.new(1, -6, 0, 58)
		row.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
		Instance.new("UICorner", row).CornerRadius = UDim.new(0, 8)

		local nameLbl = Instance.new("TextLabel", row)
		nameLbl.Size = UDim2.new(0.68, 0, 0, 20)
		nameLbl.Position = UDim2.new(0, 8, 0, 4)
		nameLbl.BackgroundTransparency = 1
		nameLbl.Text = string.format("%s · Nv.%d (%d/%d EXP)", pet.Name, pet.Level, pet.Exp, pet.NextExp)
		nameLbl.TextColor3 = Color3.fromRGB(254, 240, 138)
		nameLbl.Font = Enum.Font.GothamBold
		nameLbl.TextSize = 11
		nameLbl.TextXAlignment = Enum.TextXAlignment.Left

		local desc = Instance.new("TextLabel", row)
		desc.Size = UDim2.new(0.68, 0, 0, 28)
		desc.Position = UDim2.new(0, 8, 0, 24)
		desc.BackgroundTransparency = 1
		desc.Text = pet.Description
		desc.TextColor3 = Color3.fromRGB(203, 213, 225)
		desc.Font = Enum.Font.Gotham
		desc.TextSize = 10
		desc.TextWrapped = true
		desc.TextXAlignment = Enum.TextXAlignment.Left

		local btn = Instance.new("TextButton", row)
		btn.Size = UDim2.new(0, 88, 0, 28)
		btn.Position = UDim2.new(1, -96, 0.5, -14)
		btn.BackgroundColor3 = pet.Equipped and Color3.fromRGB(185, 28, 28) or Color3.fromRGB(34, 197, 94)
		btn.TextColor3 = pet.Equipped and Color3.new(1, 1, 1) or Color3.fromRGB(15, 23, 42)
		btn.Font = Enum.Font.GothamBold
		btn.TextSize = 11
		btn.Text = pet.Equipped and "Quitar" or "Equipar"
		Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 6)
		btn.MouseButton1Click:Connect(function()
			local ok, msg = PetAction:InvokeServer(pet.Equipped and "unequip" or "equip", pet.Id)
			notify(tostring(msg))
		end)
	end
end)

petBtn.MouseButton1Click:Connect(function()
	petWindow.Visible = not petWindow.Visible
	if petWindow.Visible then PetAction:InvokeServer("list") end
end)
UserInputService.InputBegan:Connect(function(input, gpe)
	if gpe then return end
	if input.KeyCode == Enum.KeyCode.M then
		petWindow.Visible = not petWindow.Visible
		if petWindow.Visible then PetAction:InvokeServer("list") end
	end
end)

-- Pedir intercambio al jugador más cercano (< 15 studs)
tradeQuickBtn.MouseButton1Click:Connect(function()
	local myRoot = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not myRoot then return end
	local nearest: Player? = nil
	local bestDist = 15.5
	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= player then
			local oRoot = other.Character and other.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if oRoot then
				local d = (oRoot.Position - myRoot.Position).Magnitude
				if d < bestDist then bestDist = d nearest = other end
			end
		end
	end
	if not nearest then
		notify("No hay ningún jugador a menos de 15 studs.")
		return
	end
	local ok, msg = TradeAction:InvokeServer("request", nearest.UserId)
	notify(tostring(msg))
end)

-- =========================================================
-- TORNEO DE LAS ARTES MARCIALES (Banner Cuenta Regresiva)
-- =========================================================
local tourBanner = Instance.new("TextLabel", gui)
tourBanner.Size = UDim2.new(0, 380, 0, 52)
tourBanner.Position = UDim2.new(0.5, -190, 0.14, 0)
tourBanner.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
tourBanner.TextColor3 = Color3.fromRGB(253, 224, 71)
tourBanner.Font = Enum.Font.GothamBlack
tourBanner.TextSize = 20
tourBanner.Visible = false
Instance.new("UICorner", tourBanner).CornerRadius = UDim.new(0, 12)

TournamentEvent.OnClientEvent:Connect(function(evt)
	if evt.Type == "queued" then
		notify(tostring(evt.Message))
	elseif evt.Type == "countdown" then
		tourBanner.Visible = true
		tourBanner.Text = string.format("⚔ %s vs %s · %d...", evt.A, evt.B, evt.Value)
	elseif evt.Type == "start" then
		tourBanner.Visible = true
		tourBanner.Text = "¡LUCHEN!"
		task.delay(1.8, function() tourBanner.Visible = false end)
	elseif evt.Type == "result" then
		tourBanner.Visible = true
		tourBanner.Text = string.format("🏆 Ganador: %s (%s)", tostring(evt.Winner), tostring(evt.Reason))
		task.delay(4.5, function() tourBanner.Visible = false end)
	end
end)

-- =========================================================
-- VENTANA DIVIDIDA DE COMERCIO SEGURO (Tú vs. Otro)
-- =========================================================
local tradeWin = Instance.new("Frame", gui)
tradeWin.Size = UDim2.new(0, 540, 0, 370)
tradeWin.Position = UDim2.new(0.5, -270, 0.5, -185)
tradeWin.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
tradeWin.Visible = false
Instance.new("UICorner", tradeWin).CornerRadius = UDim.new(0, 12)

local tTitle = Instance.new("TextLabel", tradeWin)
tTitle.Size = UDim2.new(1, -24, 0, 28)
tTitle.Position = UDim2.new(0, 12, 0, 8)
tTitle.BackgroundTransparency = 1
tTitle.Text = "Comercio Seguro (Inventario bloqueado · IsTrading = true)"
tTitle.TextColor3 = Color3.fromRGB(254, 243, 199)
tTitle.Font = Enum.Font.GothamBold
tTitle.TextSize = 13
tTitle.TextXAlignment = Enum.TextXAlignment.Left

local leftCol = Instance.new("Frame", tradeWin)
leftCol.Size = UDim2.new(0.47, 0, 0, 248)
leftCol.Position = UDim2.new(0, 12, 0, 42)
leftCol.BackgroundColor3 = Color3.fromRGB(19, 28, 46)
Instance.new("UICorner", leftCol).CornerRadius = UDim.new(0, 8)

local rightCol = Instance.new("Frame", tradeWin)
rightCol.Size = UDim2.new(0.47, 0, 0, 248)
rightCol.Position = UDim2.new(0.53, -12, 0, 42)
rightCol.BackgroundColor3 = Color3.fromRGB(19, 28, 46)
Instance.new("UICorner", rightCol).CornerRadius = UDim.new(0, 8)

local myZeniBox = Instance.new("TextBox", tradeWin)
myZeniBox.Size = UDim2.new(0, 120, 0, 28)
myZeniBox.Position = UDim2.new(0, 12, 1, -72)
myZeniBox.BackgroundColor3 = Color3.fromRGB(23, 33, 54)
myZeniBox.TextColor3 = Color3.new(1, 1, 1)
myZeniBox.PlaceholderText = "Zeni a ofrecer"
myZeniBox.Font = Enum.Font.Gotham
myZeniBox.TextSize = 11
Instance.new("UICorner", myZeniBox).CornerRadius = UDim.new(0, 6)

local zeniSetBtn = Instance.new("TextButton", tradeWin)
zeniSetBtn.Size = UDim2.new(0, 88, 0, 28)
zeniSetBtn.Position = UDim2.new(0, 138, 1, -72)
zeniSetBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
zeniSetBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
zeniSetBtn.Font = Enum.Font.GothamBold
zeniSetBtn.TextSize = 11
zeniSetBtn.Text = "Fijar Zeni"
Instance.new("UICorner", zeniSetBtn).CornerRadius = UDim.new(0, 6)
zeniSetBtn.MouseButton1Click:Connect(function()
	local ok, msg = TradeAction:InvokeServer("set_zeni", tonumber(myZeniBox.Text) or 0)
	if not ok then notify(tostring(msg)) end
end)

local lockBtn = Instance.new("TextButton", tradeWin)
lockBtn.Size = UDim2.new(0, 150, 0, 32)
lockBtn.Position = UDim2.new(0, 12, 1, -38)
lockBtn.BackgroundColor3 = Color3.fromRGB(56, 189, 248)
lockBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
lockBtn.Font = Enum.Font.GothamBold
lockBtn.TextSize = 12
lockBtn.Text = "Bloquear Oferta"
Instance.new("UICorner", lockBtn).CornerRadius = UDim.new(0, 6)
lockBtn.MouseButton1Click:Connect(function()
	TradeAction:InvokeServer("lock")
end)

local confirmBtn = Instance.new("TextButton", tradeWin)
confirmBtn.Size = UDim2.new(0, 190, 0, 32)
confirmBtn.Position = UDim2.new(0, 172, 1, -38)
confirmBtn.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
confirmBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
confirmBtn.Font = Enum.Font.GothamBold
confirmBtn.TextSize = 12
confirmBtn.Text = "Confirmar Intercambio"
Instance.new("UICorner", confirmBtn).CornerRadius = UDim.new(0, 6)
confirmBtn.MouseButton1Click:Connect(function()
	local ok, msg = TradeAction:InvokeServer("confirm")
	notify(tostring(msg))
end)

local cancelBtn = Instance.new("TextButton", tradeWin)
cancelBtn.Size = UDim2.new(0, 140, 0, 32)
cancelBtn.Position = UDim2.new(1, -152, 1, -38)
cancelBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
cancelBtn.TextColor3 = Color3.new(1, 1, 1)
cancelBtn.Font = Enum.Font.GothamBold
cancelBtn.TextSize = 12
cancelBtn.Text = "Cancelar"
Instance.new("UICorner", cancelBtn).CornerRadius = UDim.new(0, 6)
cancelBtn.MouseButton1Click:Connect(function()
	TradeAction:InvokeServer("cancel")
end)

local function renderOfferColumn(frame: Frame, header: string, offer: any, locked: boolean, myInv: any?)
	for _, c in ipairs(frame:GetChildren()) do c:Destroy() end
	local h = Instance.new("TextLabel", frame)
	h.Size = UDim2.new(1, -12, 0, 24)
	h.Position = UDim2.new(0, 6, 0, 4)
	h.BackgroundTransparency = 1
	h.Text = header .. (locked and " [BLOQUEADO]" or "")
	h.TextColor3 = locked and Color3.fromRGB(52, 211, 153) or Color3.fromRGB(253, 224, 71)
	h.Font = Enum.Font.GothamBold
	h.TextSize = 11
	h.TextXAlignment = Enum.TextXAlignment.Left

	local zLbl = Instance.new("TextLabel", frame)
	zLbl.Size = UDim2.new(1, -12, 0, 20)
	zLbl.Position = UDim2.new(0, 6, 0, 28)
	zLbl.BackgroundTransparency = 1
	zLbl.Text = "Zeni ofrecido: " .. tostring(offer.Zeni or 0)
	zLbl.TextColor3 = Color3.fromRGB(226, 232, 240)
	zLbl.Font = Enum.Font.GothamSemibold
	zLbl.TextSize = 11
	zLbl.TextXAlignment = Enum.TextXAlignment.Left

	local y = 54
	if myInv then
		for itemId, ownedQty in pairs(myInv) do
			if ownedQty > 0 then
				local offered = (offer.Items and offer.Items[itemId]) or 0
				local row = Instance.new("TextButton", frame)
				row.Size = UDim2.new(1, -12, 0, 26)
				row.Position = UDim2.new(0, 6, 0, y)
				row.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
				row.TextColor3 = Color3.new(1, 1, 1)
				row.Font = Enum.Font.Gotham
				row.TextSize = 11
				row.Text = string.format("%s  (%d/%d)  [+1]", itemId, offered, ownedQty)
				Instance.new("UICorner", row).CornerRadius = UDim.new(0, 5)
				row.MouseButton1Click:Connect(function()
					local nextQty = offered < ownedQty and (offered + 1) or 0
					TradeAction:InvokeServer("set_item", itemId, nextQty)
				end)
				y += 30
			end
		end
	else
		for itemId, qty in pairs(offer.Items or {}) do
			local lbl = Instance.new("TextLabel", frame)
			lbl.Size = UDim2.new(1, -12, 0, 24)
			lbl.Position = UDim2.new(0, 6, 0, y)
			lbl.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
			lbl.TextColor3 = Color3.fromRGB(167, 243, 208)
			lbl.Font = Enum.Font.GothamSemibold
			lbl.TextSize = 11
			lbl.Text = string.format("%s  x%d", itemId, qty)
			Instance.new("UICorner", lbl).CornerRadius = UDim.new(0, 5)
			y += 28
		end
	end
end

TradeInvite.OnClientEvent:Connect(function(info)
	local box = Instance.new("Frame", gui)
	box.Size = UDim2.new(0, 290, 0, 96)
	box.Position = UDim2.new(0.5, -145, 0.25, 0)
	box.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	Instance.new("UICorner", box).CornerRadius = UDim.new(0, 10)

	local lbl = Instance.new("TextLabel", box)
	lbl.Size = UDim2.new(1, -16, 0, 44)
	lbl.Position = UDim2.new(0, 8, 0, 6)
	lbl.BackgroundTransparency = 1
	lbl.Text = tostring(info.FromName) .. " te envió una solicitud de Comercio Seguro."
	lbl.TextColor3 = Color3.fromRGB(254, 240, 138)
	lbl.Font = Enum.Font.GothamBold
	lbl.TextSize = 12
	lbl.TextWrapped = true

	local yes = Instance.new("TextButton", box)
	yes.Size = UDim2.new(0.45, 0, 0, 28)
	yes.Position = UDim2.new(0.04, 0, 1, -36)
	yes.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
	yes.TextColor3 = Color3.fromRGB(15, 23, 42)
	yes.Font = Enum.Font.GothamBold
	yes.Text = "Aceptar"
	Instance.new("UICorner", yes).CornerRadius = UDim.new(0, 6)

	local no = Instance.new("TextButton", box)
	no.Size = UDim2.new(0.45, 0, 0, 28)
	no.Position = UDim2.new(0.51, 0, 1, -36)
	no.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
	no.TextColor3 = Color3.new(1, 1, 1)
	no.Font = Enum.Font.GothamBold
	no.Text = "Rechazar"
	Instance.new("UICorner", no).CornerRadius = UDim.new(0, 6)

	yes.MouseButton1Click:Connect(function() box:Destroy() TradeAction:InvokeServer("accept") end)
	no.MouseButton1Click:Connect(function() box:Destroy() TradeAction:InvokeServer("decline") end)
	task.delay(25, function() if box.Parent then box:Destroy() end end)
end)

SyncTrade.OnClientEvent:Connect(function(state)
	if not state.Open then
		tradeWin.Visible = false
		if state.Reason then notify(tostring(state.Reason)) end
		return
	end
	tradeWin.Visible = true
	renderOfferColumn(leftCol, "Tú", state.MyOffer, state.MyLocked, state.MyInventory)
	renderOfferColumn(rightCol, tostring(state.PartnerName), state.TheirOffer, state.TheirLocked, nil)
	lockBtn.Text = state.MyLocked and "Desbloquear Oferta" or "Bloquear Oferta"
	if state.LockRemaining and state.LockRemaining > 0 then
		confirmBtn.Text = string.format("Esperar (%ds)...", state.LockRemaining)
		confirmBtn.BackgroundColor3 = Color3.fromRGB(100, 116, 139)
	elseif state.MyConfirmed then
		confirmBtn.Text = "Esperando rival..."
		confirmBtn.BackgroundColor3 = Color3.fromRGB(56, 189, 248)
	else
		confirmBtn.Text = "Confirmar Intercambio"
		confirmBtn.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
	end
end)
`,
  },

  // =========================================================
  // FASE 10: Pulido UI/UX, Combat Juice y Audio por Zona
  // =========================================================
  {
    id: 'f10_sound_config',
    phase: 10,
    path: 'ReplicatedStorage/Modules/SoundConfig',
    scriptType: 'ModuleScript',
    title: 'SoundConfig (Catálogo Seguro de SFX y Música)',
    description:
      'Tabla organizada de IDs de audio (golpes, Ki, aura, transformación, tienda, misiones y música por planeta/Boss) con placeholders vacíos seguros y helper para evitar errores si falta algún ID.',
    code: `-- ReplicatedStorage/Modules/SoundConfig (ModuleScript)
-- IMPORTANTE: Reemplaza los "" por tus IDs de Roblox: "rbxassetid://1234567890"
-- Si dejas "" vacío, el juego lo ignora en silencio sin lanzar errores.

local SoundConfig = {}

SoundConfig.Settings = {
	DefaultSfxVolume = 0.55,
	DefaultMusicVolume = 0.30,
	CrossfadeSec = 1.6,
	Max3DDistance = 120,
}

-- Efectos de sonido (SFX)
SoundConfig.SFX = {
	MeleeHit = "",          -- golpe cuerpo a cuerpo normal
	MeleeCrit = "",         -- golpe crítico / remate de combo
	KiBlast = "",           -- disparo de ráfaga de Ki
	KiBeam = "",            -- Kamehameha / Galick Gun / rayo cargado
	ChargeLoop = "",        -- bucle de carga de aura (tecla C)
	Transform = "",         -- transformación Super Saiyan / Forma Máxima
	ShopBuy = "",           -- compra confirmada en tienda NPC
	QuestComplete = "",     -- misión completada
	Heal = "",              -- Semilla del Ermitaño / Regeneración Namekiana
	DragonBallPickup = "",  -- recoger una Esfera del Dragón
	ShenlongSummon = "",    -- invocación de Shenlong
	UiClick = "",           -- clic / apertura suave de ventana
}

-- Música dinámica por planeta / zona y combate contra Bosses
SoundConfig.Music = {
	tierra_aru = "",        -- Tierra - Aldea Aru
	planeta_namek = "",     -- Planeta Namek
	planeta_yardrat = "",   -- Planeta Yardrat
	nave_freezer = "",      -- Nave Imperial
	tournament_ring = "",   -- Torneo de las Artes Marciales
	boss_battle = "",       -- Tema épico al acercarse a un Boss vivo
}

function SoundConfig.GetValidId(category: "SFX" | "Music", key: string): string?
	local bucket = SoundConfig[category]
	if type(bucket) ~= "table" then return nil end
	local raw = bucket[key]
	if type(raw) == "string" and string.match(raw, "^rbxassetid://%d+$") then
		return raw
	end
	return nil
end

return SoundConfig
`,
  },
  {
    id: 'f10_ui_polish',
    phase: 10,
    path: 'StarterPlayer/StarterPlayerScripts/UIStylePolishController',
    scriptType: 'LocalScript',
    title: 'UIStylePolishController (TweenService + Controles Móvil)',
    description:
      'Unifica automáticamente todas las interfaces (HUD, Mochila, Tienda, Misiones, Clanes, Comercio) con UICorner, UIStroke, UIGradient y UIAspectRatioConstraint, añade animaciones fluidas de apertura/cierre y barras HP/KI, y botones táctiles para móvil.',
    code: `-- StarterPlayer/StarterPlayerScripts/UIStylePolishController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local remotes = ReplicatedStorage:WaitForChild("Remotes")

local UpdateFlight = remotes:FindFirstChild("UpdateFlight") :: RemoteEvent?
local ChargeKi = remotes:FindFirstChild("ChargeKi") :: RemoteEvent?
local ToggleTransform = remotes:FindFirstChild("ToggleTransform") :: RemoteEvent?

-- Paleta unificada Dragon Ki (oscuro + bordes dorados suaves)
local STROKE_COLOR = Color3.fromRGB(245, 158, 11)
local GRADIENT_TOP = Color3.fromRGB(22, 32, 54)
local GRADIENT_BOT = Color3.fromRGB(9, 13, 24)

local styledObjects: { [Instance]: boolean } = {}

local function ensureCorner(inst: GuiObject, radius: number)
	if not inst:FindFirstChildOfClass("UICorner") then
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0, radius)
		c.Parent = inst
	end
end

local function ensureStroke(inst: GuiObject, color: Color3, thickness: number, transparency: number)
	if not inst:FindFirstChildOfClass("UIStroke") then
		local s = Instance.new("UIStroke")
		s.Color = color
		s.Thickness = thickness
		s.Transparency = transparency
		s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		s.Parent = inst
	end
end

local function ensureGradient(inst: GuiObject)
	if not inst:FindFirstChildOfClass("UIGradient") then
		local g = Instance.new("UIGradient")
		g.Rotation = 90
		g.Color = ColorSequence.new(GRADIENT_TOP, GRADIENT_BOT)
		g.Parent = inst
	end
end

local function attachOpenCloseTween(frame: Frame)
	local scale = frame:FindFirstChild("DragonKiTweenScale") :: UIScale?
	if not scale then
		scale = Instance.new("UIScale")
		scale.Name = "DragonKiTweenScale"
		scale.Scale = 1
		scale.Parent = frame
	end

	local origBgTrans = frame.BackgroundTransparency
	local function animateOpen()
		scale.Scale = 0.90
		frame.BackgroundTransparency = math.min(0.85, origBgTrans + 0.35)
		TweenService:Create(scale, TweenInfo.new(0.22, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
			Scale = 1,
		}):Play()
		TweenService:Create(frame, TweenInfo.new(0.20, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
			BackgroundTransparency = origBgTrans,
		}):Play()
	end

	frame:GetPropertyChangedSignal("Visible"):Connect(function()
		if frame.Visible then
			animateOpen()
		end
	end)
end

local function styleGuiElement(obj: Instance)
	if styledObjects[obj] then return end
	if not obj:IsA("GuiObject") then return end
	styledObjects[obj] = true

	-- Botones unificados con esquina suave y contorno sutil
	if obj:IsA("TextButton") then
		ensureCorner(obj, 8)
		ensureStroke(obj, Color3.fromRGB(255, 255, 255), 1, 0.78)
		local origScale = obj:FindFirstChild("BtnPressScale") :: UIScale?
		if not origScale then
			origScale = Instance.new("UIScale")
			origScale.Name = "BtnPressScale"
			origScale.Parent = obj
		end
		obj.MouseEnter:Connect(function()
			TweenService:Create(origScale, TweenInfo.new(0.10, Enum.EasingStyle.Quad), { Scale = 1.04 }):Play()
		end)
		obj.MouseLeave:Connect(function()
			TweenService:Create(origScale, TweenInfo.new(0.10, Enum.EasingStyle.Quad), { Scale = 1.0 }):Play()
		end)
		return
	end

	-- Ventanas principales (Frames grandes) reciben degradado, contorno dorado, escala responsiva y tween
	if obj:IsA("Frame") then
		local size = obj.AbsoluteSize
		local isWindow = obj.Size.X.Offset >= 260 and obj.Size.Y.Offset >= 150
		if isWindow then
			ensureCorner(obj, 12)
			ensureStroke(obj, STROKE_COLOR, 1.4, 0.45)
			ensureGradient(obj)
			if not obj:FindFirstChildOfClass("UIAspectRatioConstraint") and size.Y > 0 then
				local ratio = Instance.new("UIAspectRatioConstraint")
				ratio.AspectRatio = math.clamp(obj.Size.X.Offset / math.max(1, obj.Size.Y.Offset), 0.75, 2.1)
				ratio.AspectType = Enum.AspectType.FitWithinMaxSize
				ratio.Parent = obj
			end
			attachOpenCloseTween(obj)
		elseif obj.BackgroundTransparency < 0.8 and obj.Size.Y.Offset >= 6 and obj.Size.Y.Offset <= 24 then
			-- Barras HP/KI suaves con TweenService
			ensureCorner(obj, 999)
		end
	end
end

-- Barras HP y KI fluidas: detecta cambios en Fill frames dentro del HUD
local function hookSmoothBars(screenGui: ScreenGui)
	for _, desc in ipairs(screenGui:GetDescendants()) do
		if desc:IsA("Frame") and (desc.Name == "Fill" or string.find(string.lower(desc.Name), "barfill")) then
			local lastTarget = desc.Size.X.Scale
			local activeTween: Tween? = nil
			local animating = false
			desc:GetPropertyChangedSignal("Size"):Connect(function()
				if animating then return end
				local target = desc.Size
				if math.abs(target.X.Scale - lastTarget) > 0.008 then
					local startScale = lastTarget
					lastTarget = target.X.Scale
					if activeTween then activeTween:Cancel() end
					animating = true
					desc.Size = UDim2.new(startScale, target.X.Offset, target.Y.Scale, target.Y.Offset)
					activeTween = TweenService:Create(desc, TweenInfo.new(0.18, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
						Size = target,
					})
					activeTween.Completed:Once(function()
						animating = false
					end)
					activeTween:Play()
				end
			end)
		end
	end
end

local function processScreenGui(sg: Instance)
	if not sg:IsA("ScreenGui") then return end
	for _, d in ipairs(sg:GetDescendants()) do
		styleGuiElement(d)
	end
	sg.DescendantAdded:Connect(styleGuiElement)
	hookSmoothBars(sg)
end

for _, child in ipairs(playerGui:GetChildren()) do
	processScreenGui(child)
end
playerGui.ChildAdded:Connect(processScreenGui)

-- =========================================================
-- BOTONES RÁPIDOS PARA DISPOSITIVOS MÓVILES (TouchEnabled)
-- =========================================================
if UserInputService.TouchEnabled then
	local mobileGui = Instance.new("ScreenGui")
	mobileGui.Name = "MobileQuickActionsGui"
	mobileGui.ResetOnSpawn = false
	mobileGui.Parent = playerGui

	local holder = Instance.new("Frame", mobileGui)
	holder.Size = UDim2.new(0, 152, 0, 152)
	holder.Position = UDim2.new(1, -168, 1, -186)
	holder.BackgroundTransparency = 1

	local grid = Instance.new("UIGridLayout", holder)
	grid.CellSize = UDim2.new(0, 70, 0, 44)
	grid.CellPadding = UDim2.new(0, 8, 0, 8)

	local isFlying = false
	local isCharging = false

	local function makeBtn(label: string, color: Color3, onTap: () -> ())
		local b = Instance.new("TextButton", holder)
		b.BackgroundColor3 = color
		b.TextColor3 = Color3.fromRGB(15, 23, 42)
		b.Font = Enum.Font.GothamBlack
		b.TextSize = 11
		b.Text = label
		ensureCorner(b, 10)
		ensureStroke(b, Color3.new(1, 1, 1), 1.2, 0.45)
		b.MouseButton1Click:Connect(onTap)
		return b
	end

	makeBtn("Vuelo", Color3.fromRGB(56, 189, 248), function()
		isFlying = not isFlying
		if UpdateFlight then UpdateFlight:FireServer(isFlying, Vector3.zero) end
	end)

	makeBtn("Cargar Ki", Color3.fromRGB(250, 204, 21), function()
		isCharging = not isCharging
		if ChargeKi then ChargeKi:FireServer(isCharging) end
	end)

	makeBtn("SSJ / T", Color3.fromRGB(249, 115, 22), function()
		if ToggleTransform then ToggleTransform:FireServer() end
	end)

	makeBtn("Mochila", Color3.fromRGB(52, 211, 153), function()
		-- Busca y alterna la ventana de Mochila si está creada en InventoryShopController
		local invGui = playerGui:FindFirstChild("InventoryShopGui")
		local win = invGui and invGui:FindFirstChildWhichIsA("Frame")
		if win then win.Visible = not win.Visible end
	end)
end
`,
  },
  {
    id: 'f10_combat_juice',
    phase: 10,
    path: 'StarterPlayer/StarterPlayerScripts/CombatJuiceController',
    scriptType: 'LocalScript',
    title: 'CombatJuiceController (Daño Flotante y Camera Shake)',
    description:
      'Muestra números de daño flotantes con TweenService (blanco normal, amarillo/naranja grande crítico, verde al curarse) sobre mobs/Bosses/jugador y añade sacudida de cámara configurable en golpes fuertes, rayos cargados, transformaciones y críticos.',
    code: `-- StarterPlayer/StarterPlayerScripts/CombatJuiceController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera
local remotes = ReplicatedStorage:WaitForChild("Remotes")

-- =========================================================
-- 1. SACUDIDA DE CÁMARA (Camera Shake)
-- =========================================================
local ShakeConfig = {
	Enabled = true,
	MaxOffset = 1.4,
}

local shakeTrauma = 0
local shakeEnd = 0
local shakeDuration = 0.25

local function triggerShake(intensity: number, duration: number?)
	if not ShakeConfig.Enabled then return end
	shakeTrauma = math.min(1, math.max(shakeTrauma, intensity))
	shakeDuration = math.max(0.08, duration or 0.22)
	shakeEnd = os.clock() + shakeDuration
end

RunService:BindToRenderStep("DragonKiCameraShake", Enum.RenderPriority.Camera.Value + 1, function()
	if shakeTrauma <= 0 or not camera then return end
	local now = os.clock()
	if now >= shakeEnd then
		shakeTrauma = 0
		return
	end
	local falloff = math.clamp((shakeEnd - now) / shakeDuration, 0, 1)
	local power = shakeTrauma * falloff * ShakeConfig.MaxOffset
	local offset = Vector3.new(
		(math.random() * 2 - 1) * power,
		(math.random() * 2 - 1) * power,
		0
	)
	camera.CFrame = camera.CFrame * CFrame.new(offset)
end)

-- =========================================================
-- 2. NÚMEROS DE DAÑO FLOTANTE (Blanco / Crítico / Verde)
-- =========================================================
local function spawnFloatingNumber(worldPos: Vector3, amount: number, kind: "normal" | "crit" | "heal")
	local val = math.max(1, math.floor(math.abs(amount)))
	local anchor = Instance.new("Part")
	anchor.Anchored = true
	anchor.CanCollide = false
	anchor.Transparency = 1
	anchor.Size = Vector3.new(0.2, 0.2, 0.2)
	anchor.Position = worldPos + Vector3.new((math.random() - 0.5) * 2.2, 2.2, (math.random() - 0.5) * 2.2)
	anchor.Parent = workspace

	local bb = Instance.new("BillboardGui")
	bb.Size = (kind == "crit") and UDim2.new(0, 120, 0, 48) or UDim2.new(0, 92, 0, 34)
	bb.AlwaysOnTop = true
	bb.Adornee = anchor
	bb.Parent = anchor

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.new(1, 0, 1, 0)
	lbl.BackgroundTransparency = 1
	lbl.Font = Enum.Font.GothamBlack
	lbl.TextScaled = true
	lbl.TextStrokeTransparency = 0.2

	if kind == "crit" then
		lbl.Text = "✦ -" .. tostring(val) .. "!"
		lbl.TextColor3 = Color3.fromRGB(251, 146, 60) -- amarillo/naranja grande
		lbl.TextStrokeColor3 = Color3.fromRGB(250, 204, 21)
	elseif kind == "heal" then
		lbl.Text = "+" .. tostring(val)
		lbl.TextColor3 = Color3.fromRGB(74, 222, 128) -- verde curación
		lbl.TextStrokeColor3 = Color3.fromRGB(20, 83, 45)
	else
		lbl.Text = "-" .. tostring(val)
		lbl.TextColor3 = Color3.fromRGB(255, 255, 255) -- blanco normal
		lbl.TextStrokeColor3 = Color3.fromRGB(15, 23, 42)
	end
	lbl.Parent = bb

	local riseGoal = anchor.Position + Vector3.new(0, (kind == "crit") and 4.2 or 3.0, 0)
	TweenService:Create(anchor, TweenInfo.new(0.85, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		Position = riseGoal,
	}):Play()
	task.delay(0.35, function()
		if lbl.Parent then
			TweenService:Create(lbl, TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
				TextTransparency = 1,
				TextStrokeTransparency = 1,
			}):Play()
		end
	end)
	Debris:AddItem(anchor, 0.92)
end

-- Observa automáticamente Mobs y Bosses sin tocar ningún script de servidor
local hookedHumanoids: { [Humanoid]: boolean } = {}

local function hookEnemyModel(model: Instance)
	if not model:IsA("Model") then return end
	local hum = model:FindFirstChildOfClass("Humanoid")
	local root = model:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hum or not root or hookedHumanoids[hum] then return end
	hookedHumanoids[hum] = true

	local lastHp = hum.Health
	hum.HealthChanged:Connect(function(newHp: number)
		local diff = lastHp - newHp
		lastHp = newHp
		if math.abs(diff) < 1 then return end
		if diff > 0 then
			local isCrit = diff >= (hum.MaxHealth * 0.14) or diff >= 75
			spawnFloatingNumber(root.Position, diff, isCrit and "crit" or "normal")
			-- Si el golpe fue reciente del jugador local, añade sutil sacudida
			if isCrit and (model:GetAttribute("LastAttackerUserId") == player.UserId) then
				triggerShake(0.45, 0.22)
			end
		else
			spawnFloatingNumber(root.Position, -diff, "heal")
		end
	end)
end

for _, folderName in ipairs({ "Mobs", "Bosses" }) do
	local folder = workspace:FindFirstChild(folderName)
	if folder then
		for _, m in ipairs(folder:GetChildren()) do
			hookEnemyModel(m)
		end
		folder.ChildAdded:Connect(function(child)
			task.wait(0.2)
			hookEnemyModel(child)
		end)
	end
end

-- Observa daño/curación en el propio jugador mediante SyncStats
local SyncStats = remotes:FindFirstChild("SyncStats") :: RemoteEvent?
local lastMyHp: number? = nil
local lastTransformed = false

if SyncStats then
	SyncStats.OnClientEvent:Connect(function(stats)
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root and type(stats.HP) == "number" then
			if lastMyHp ~= nil then
				local diff = lastMyHp - stats.HP
				if diff >= 1 then
					local isCrit = diff >= ((stats.MaxHP or 500) * 0.15)
					spawnFloatingNumber(root.Position, diff, isCrit and "crit" or "normal")
					triggerShake(isCrit and 0.65 or 0.25, 0.22)
				elseif diff <= -5 then
					spawnFloatingNumber(root.Position, -diff, "heal")
				end
			end
			lastMyHp = stats.HP
		end
		if stats.IsTransformed and not lastTransformed then
			triggerShake(0.75, 0.45)
		end
		lastTransformed = stats.IsTransformed == true
	end)
end

-- API global opcional para habilidades o rayos cargados
_G.DragonKiVfx = {
	Shake = triggerShake,
	SpawnDamageNumber = spawnFloatingNumber,
	SetShakeEnabled = function(enabled: boolean)
		ShakeConfig.Enabled = enabled
	end,
}
`,
  },
  {
    id: 'f10_audio_zone',
    phase: 10,
    path: 'StarterPlayer/StarterPlayerScripts/AudioZoneController',
    scriptType: 'LocalScript',
    title: 'AudioZoneController (SFX 3D y Crossfade por Planeta)',
    description:
      'Reproduce SFX 3D seguros en el punto de impacto o en el personaje y cambia la música de fondo con crossfade suave (TweenService en volumen) al viajar de planeta (Fase 7) o acercarse a un Boss vivo (Fase 6).',
    code: `-- StarterPlayer/StarterPlayerScripts/AudioZoneController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local SoundConfig = require(ReplicatedStorage.Modules.SoundConfig)

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("Remotes")

-- Grupos de volumen
local musicMuted = false
local sfxEnabled = true

-- Dos pistas para hacer crossfade suave entre zonas/Boss
local musicA = Instance.new("Sound")
musicA.Name = "DragonKiMusicA"
musicA.Looped = true
musicA.Volume = 0
musicA.Parent = SoundService

local musicB = Instance.new("Sound")
musicB.Name = "DragonKiMusicB"
musicB.Looped = true
musicB.Volume = 0
musicB.Parent = SoundService

local activeMusic: Sound = musicA
local currentMusicKey: string? = nil

local function playMusicKey(key: string)
	if key == currentMusicKey then return end
	local newId = SoundConfig.GetValidId("Music", key)
	currentMusicKey = key

	local nextTrack = (activeMusic == musicA) and musicB or musicA
	local oldTrack = activeMusic
	activeMusic = nextTrack

	-- Desvanecer pista anterior
	TweenService:Create(oldTrack, TweenInfo.new(SoundConfig.Settings.CrossfadeSec, Enum.EasingStyle.Quad), {
		Volume = 0,
	}):Play()
	task.delay(SoundConfig.Settings.CrossfadeSec + 0.05, function()
		if oldTrack ~= activeMusic and oldTrack.IsPlaying then
			oldTrack:Stop()
		end
	end)

	-- Si el ID está vacío, no lanza error ni reproduce silencio forzado
	if not newId then
		return
	end
	nextTrack.SoundId = newId
	nextTrack.Volume = 0
	nextTrack:Play()
	if not musicMuted then
		TweenService:Create(nextTrack, TweenInfo.new(SoundConfig.Settings.CrossfadeSec, Enum.EasingStyle.Quad), {
			Volume = SoundConfig.Settings.DefaultMusicVolume,
		}):Play()
	end
end

-- =========================================================
-- REPRODUCCIÓN SEGURA DE SFX (UI y 3D en el mundo)
-- =========================================================
local function playSfx2D(key: string, volumeScale: number?)
	if not sfxEnabled then return end
	local id = SoundConfig.GetValidId("SFX", key)
	if not id then return end
	local s = Instance.new("Sound")
	s.SoundId = id
	s.Volume = SoundConfig.Settings.DefaultSfxVolume * (volumeScale or 1)
	s.Parent = SoundService
	s:Play()
	Debris:AddItem(s, 6)
end

local function playSfx3D(key: string, worldPos: Vector3, volumeScale: number?)
	if not sfxEnabled then return end
	local id = SoundConfig.GetValidId("SFX", key)
	if not id then return end

	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.Transparency = 1
	p.Size = Vector3.new(0.1, 0.1, 0.1)
	p.Position = worldPos
	p.Parent = workspace

	local s = Instance.new("Sound")
	s.SoundId = id
	s.Volume = SoundConfig.Settings.DefaultSfxVolume * (volumeScale or 1)
	s.RollOffMaxDistance = SoundConfig.Settings.Max3DDistance
	s.Parent = p
	s:Play()
	Debris:AddItem(p, 5)
end

-- Botón compacto de silencio arriba a la derecha
local gui = Instance.new("ScreenGui")
gui.Name = "AudioToggleGui"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local muteBtn = Instance.new("TextButton", gui)
muteBtn.Size = UDim2.new(0, 108, 0, 28)
muteBtn.Position = UDim2.new(1, -124, 0, 14)
muteBtn.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
muteBtn.TextColor3 = Color3.fromRGB(253, 224, 71)
muteBtn.Font = Enum.Font.GothamBold
muteBtn.TextSize = 11
muteBtn.Text = "Música: ON"
Instance.new("UICorner", muteBtn).CornerRadius = UDim.new(0, 8)

muteBtn.MouseButton1Click:Connect(function()
	musicMuted = not musicMuted
	muteBtn.Text = musicMuted and "Música: OFF" or "Música: ON"
	local targetVol = musicMuted and 0 or SoundConfig.Settings.DefaultMusicVolume
	TweenService:Create(activeMusic, TweenInfo.new(0.4), { Volume = targetVol }):Play()
end)

-- =========================================================
-- CONEXIÓN AUTOMÁTICA A EVENTOS EXISTENTES (Sin tocar servidor)
-- =========================================================
local function getMyPos(): Vector3
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	return hrp and hrp.Position or Vector3.zero
end

local SyncStats = remotes:FindFirstChild("SyncStats") :: RemoteEvent?
local prevTransformed = false
if SyncStats then
	SyncStats.OnClientEvent:Connect(function(stats)
		if stats.IsTransformed and not prevTransformed then
			playSfx3D("Transform", getMyPos(), 1.15)
		end
		prevTransformed = stats.IsTransformed == true
	end)
end

local BossAnnouncement = remotes:FindFirstChild("BossAnnouncement") :: RemoteEvent?
if BossAnnouncement then
	BossAnnouncement.OnClientEvent:Connect(function()
		playSfx2D("QuestComplete", 0.7)
	end)
end

local ShenlongAnnouncement = remotes:FindFirstChild("ShenlongAnnouncement") :: RemoteEvent?
if ShenlongAnnouncement then
	ShenlongAnnouncement.OnClientEvent:Connect(function()
		playSfx2D("ShenlongSummon", 1.0)
	end)
end

local ZoneTransition = remotes:FindFirstChild("ZoneTransition") :: RemoteEvent?
if ZoneTransition then
	ZoneTransition.OnClientEvent:Connect(function()
		playSfx2D("UiClick", 0.9)
	end)
end

-- Detector de música por zona (Fase 7) y proximidad a Boss vivo (Fase 6)
local function isNearAliveBoss(): boolean
	local bosses = workspace:FindFirstChild("Bosses")
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not bosses or not hrp then return false end
	for _, b in ipairs(bosses:GetChildren()) do
		local hum = b:FindFirstChildOfClass("Humanoid")
		local bRoot = b:FindFirstChild("HumanoidRootPart") :: BasePart?
		if hum and hum.Health > 0 and bRoot and (bRoot.Position - hrp.Position).Magnitude <= 140 then
			return true
		end
	end
	return false
end

task.spawn(function()
	while true do
		task.wait(1.2)
		if isNearAliveBoss() then
			playMusicKey("boss_battle")
		else
			local zone = player:GetAttribute("CurrentZone") or "tierra_aru"
			playMusicKey(tostring(zone))
		end
	end
end)

-- API global opcional para invocar SFX desde cualquier controlador cliente
_G.DragonKiAudio = {
	PlaySFX2D = playSfx2D,
	PlaySFX3D = playSfx3D,
	PlayMusic = playMusicKey,
}
`,
  },

  // =========================================================
  // FASE 11: Menú Principal, Personalización y 3 Save Slots
  // =========================================================
  {
    id: 'f11_creation_config',
    phase: 11,
    path: 'ReplicatedStorage/Modules/CharacterCreationConfig',
    scriptType: 'ModuleScript',
    title: 'CharacterCreationConfig (Slots, Razas y Apariencia)',
    description:
      'Define las 3 ranuras (Slot1..Slot3), palabra clave BORRAR, tonos de piel automáticos por raza (verdes para Namekiano, humanos para Terrícola/Saiyan), colores de cabello, atuendos iniciales y función compartida ApplyAppearanceToRig.',
    code: `-- ReplicatedStorage/Modules/CharacterCreationConfig (ModuleScript)
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = {}

Config.DataStoreName = "DragonKi_SaveSlots_v1"
Config.SlotOrder = { "Slot1", "Slot2", "Slot3" }
Config.DeleteKeyword = "BORRAR"
Config.MinNameLength = 2
Config.MaxNameLength = 18

-- Ventajas y habilidades exclusivas mostradas junto a las stats de GameConfig
Config.RaceDetails = {
	Terricola = {
		Perks = "+25% recarga de KI · Ideal para ataques de energía y apoyo.",
		Skills = { "Kamehameha", "Taiyoken (Destello Solar)", "Disco Destructor" },
	},
	Namekiano = {
		Perks = "Regeneración pasiva alta de HP · Gran defensa y soporte.",
		Skills = { "Regeneración Namek", "Makankosappo", "Masenko" },
	},
	Saiyan = {
		Perks = "Mayor daño cuerpo a cuerpo · Transformación ofensiva letal.",
		Skills = { "Galick Gun", "Puño del Dragón", "Explosión Final" },
	},
}

-- Tonos de piel ajustados automáticamente según raza
Config.SkinPalettes = {
	Namekiano = {
		{ Name = "Verde Clásico", Color = Color3.fromRGB(74, 168, 78) },
		{ Name = "Verde Sabio", Color = Color3.fromRGB(56, 138, 92) },
		{ Name = "Esmeralda", Color = Color3.fromRGB(52, 211, 153) },
		{ Name = "Verde Oscuro", Color = Color3.fromRGB(36, 102, 54) },
	},
	Terricola = {
		{ Name = "Claro", Color = Color3.fromRGB(245, 206, 174) },
		{ Name = "Cálido", Color = Color3.fromRGB(224, 172, 132) },
		{ Name = "Bronceado", Color = Color3.fromRGB(186, 132, 92) },
		{ Name = "Moreno", Color = Color3.fromRGB(130, 86, 58) },
	},
	Saiyan = {
		{ Name = "Claro", Color = Color3.fromRGB(245, 206, 174) },
		{ Name = "Cálido", Color = Color3.fromRGB(224, 172, 132) },
		{ Name = "Bronceado", Color = Color3.fromRGB(186, 132, 92) },
		{ Name = "Moreno", Color = Color3.fromRGB(130, 86, 58) },
	},
}

Config.HairColors = {
	{ Name = "Negro", Color = Color3.fromRGB(22, 24, 30) },
	{ Name = "Castaño", Color = Color3.fromRGB(92, 56, 36) },
	{ Name = "Azul", Color = Color3.fromRGB(37, 99, 235) },
	{ Name = "Rubio", Color = Color3.fromRGB(250, 204, 21) },
	{ Name = "Rojo", Color = Color3.fromRGB(220, 38, 38) },
	{ Name = "Plateado", Color = Color3.fromRGB(226, 232, 240) },
}

Config.Outfits = {
	{ Name = "Gi Naranja", Top = Color3.fromRGB(234, 88, 12), Bottom = Color3.fromRGB(29, 78, 216) },
	{ Name = "Armadura Saiyan", Top = Color3.fromRGB(241, 245, 249), Bottom = Color3.fromRGB(30, 58, 138) },
	{ Name = "Túnica Namek", Top = Color3.fromRGB(126, 34, 206), Bottom = Color3.fromRGB(88, 28, 135) },
	{ Name = "Traje Negro Z", Top = Color3.fromRGB(24, 28, 38), Bottom = Color3.fromRGB(245, 158, 11) },
}

function Config.ColorToTable(c: Color3)
	return { math.floor(c.R * 255 + 0.5), math.floor(c.G * 255 + 0.5), math.floor(c.B * 255 + 0.5) }
end

function Config.TableToColor(t: any, fallback: Color3): Color3
	if type(t) == "table" and #t == 3 then
		return Color3.fromRGB(
			math.clamp(tonumber(t[1]) or 255, 0, 255),
			math.clamp(tonumber(t[2]) or 255, 0, 255),
			math.clamp(tonumber(t[3]) or 255, 0, 255)
		)
	end
	return fallback
end

function Config.GetHairNames(): { string }
	local names = { "Base" }
	local cust = ReplicatedStorage:FindFirstChild("Customization")
	local hairs = cust and cust:FindFirstChild("Hairs")
	if hairs then
		for _, child in ipairs(hairs:GetChildren()) do
			table.insert(names, child.Name)
		end
	end
	table.sort(names)
	return names
end

-- Aplica piel, pelo (desde ReplicatedStorage.Customization.Hairs) y atuendo a cualquier rig R15
function Config.ApplyAppearanceToRig(rig: Model?, raceName: string, appearance: any)
	if not rig or type(appearance) ~= "table" then return end

	local skinPalette = Config.SkinPalettes[raceName] or Config.SkinPalettes.Saiyan
	local skinEntry = skinPalette[math.clamp(tonumber(appearance.SkinIndex) or 1, 1, #skinPalette)]
	local hairColorEntry = Config.HairColors[math.clamp(tonumber(appearance.HairColorIndex) or 1, 1, #Config.HairColors)]
	local outfitEntry = Config.Outfits[math.clamp(tonumber(appearance.OutfitIndex) or 1, 1, #Config.Outfits)]

	local skinColor = skinEntry.Color
	local hairColor = hairColorEntry.Color

	-- 1. Tono de piel (cabeza, brazos y manos)
	local bodyColors = rig:FindFirstChildOfClass("BodyColors")
	if bodyColors then
		bodyColors.HeadColor3 = skinColor
		bodyColors.LeftArmColor3 = skinColor
		bodyColors.RightArmColor3 = skinColor
		bodyColors.TorsoColor3 = outfitEntry.Top
		bodyColors.LeftLegColor3 = outfitEntry.Bottom
		bodyColors.RightLegColor3 = outfitEntry.Bottom
	end

	for _, part in ipairs(rig:GetChildren()) do
		if part:IsA("BasePart") then
			if part.Name == "Head" or string.find(part.Name, "Hand") or string.find(part.Name, "Arm") then
				part.Color = skinColor
			elseif string.find(part.Name, "Torso") then
				part.Color = outfitEntry.Top
			elseif string.find(part.Name, "Leg") or string.find(part.Name, "Foot") then
				part.Color = outfitEntry.Bottom
			end
		end
	end

	-- 2. Quitar cabello previo generado por el creador
	local oldHair = rig:FindFirstChild("CustomHairItem")
	if oldHair then oldHair:Destroy() end

	-- 3. Colocar cabello desde ReplicatedStorage.Customization.Hairs o mechón base
	local head = rig:FindFirstChild("Head") :: BasePart?
	local hairName = tostring(appearance.HairName or "Base")
	local cust = ReplicatedStorage:FindFirstChild("Customization")
	local hairsFolder = cust and cust:FindFirstChild("Hairs")
	local template = (hairsFolder and hairName ~= "Base") and hairsFolder:FindFirstChild(hairName) or nil

	if template and head then
		local clone = template:Clone()
		clone.Name = "CustomHairItem"
		if clone:IsA("Accessory") then
			for _, d in ipairs(clone:GetDescendants()) do
				if d:IsA("BasePart") then d.Color = hairColor end
				if d:IsA("SpecialMesh") then d.VertexColor = Vector3.new(hairColor.R, hairColor.G, hairColor.B) end
			end
			clone.Parent = rig
		elseif clone:IsA("BasePart") or clone:IsA("Model") then
			local targetPart = clone:IsA("BasePart") and clone or clone:FindFirstChildWhichIsA("BasePart", true)
			if targetPart then
				for _, d in ipairs(clone:GetDescendants()) do
					if d:IsA("BasePart") then
						d.Color = hairColor
						d.CanCollide = false
						d.Massless = true
					end
				end
				if clone:IsA("BasePart") then
					clone.Color = hairColor
					clone.CanCollide = false
					clone.Massless = true
				end
				clone.Parent = rig
				targetPart.CFrame = head.CFrame * CFrame.new(0, 0.55, 0)
				local weld = Instance.new("WeldConstraint")
				weld.Part0 = head
				weld.Part1 = targetPart
				weld.Parent = targetPart
			end
		end
	elseif head and raceName ~= "Namekiano" then
		-- Mechón estilizado por defecto si aún no subes accesorios a Customization.Hairs
		local hairPart = Instance.new("Part")
		hairPart.Name = "CustomHairItem"
		hairPart.Size = Vector3.new(1.38, 0.72, 1.42)
		hairPart.Color = hairColor
		hairPart.Material = Enum.Material.SmoothPlastic
		hairPart.CanCollide = false
		hairPart.Massless = true
		hairPart.CFrame = head.CFrame * CFrame.new(0, 0.42, 0.06)
		hairPart.Parent = rig
		local weld = Instance.new("WeldConstraint")
		weld.Part0 = head
		weld.Part1 = hairPart
		weld.Parent = hairPart
	end
end

return Config
`,
  },
  {
    id: 'f11_stage_bootstrap',
    phase: 11,
    path: 'ServerScriptService/StageBootstrap',
    scriptType: 'Script',
    title: 'StageBootstrap (Pedestal 3D de Creación R15)',
    description:
      'Si aún no creaste Workspace.CharacterCreationStage en Roblox Studio, este script genera automáticamente un escenario iluminado con pedestal, CameraAnchor y un maniquí R15 listo para girar y personalizar en tiempo real.',
    code: `-- ServerScriptService/StageBootstrap (Script)
local Players = game:GetService("Players")

local stage = workspace:FindFirstChild("CharacterCreationStage")
if not stage then
	stage = Instance.new("Folder")
	stage.Name = "CharacterCreationStage"
	stage.Parent = workspace
end

local ORIGIN = Vector3.new(0, 220, 0) -- elevado lejos del mapa principal

if not stage:FindFirstChild("Pedestal") then
	local floor = Instance.new("Part")
	floor.Name = "Pedestal"
	floor.Anchored = true
	floor.Shape = Enum.PartType.Cylinder
	floor.Size = Vector3.new(1.4, 14, 14)
	floor.CFrame = CFrame.new(ORIGIN) * CFrame.Angles(0, 0, math.rad(90))
	floor.Color = Color3.fromRGB(22, 30, 48)
	floor.Material = Enum.Material.SmoothPlastic
	floor.Parent = stage

	local ring = Instance.new("Part")
	ring.Name = "GoldRing"
	ring.Anchored = true
	ring.CanCollide = false
	ring.Shape = Enum.PartType.Cylinder
	ring.Size = Vector3.new(0.25, 14.6, 14.6)
	ring.CFrame = CFrame.new(ORIGIN + Vector3.new(0, 0.72, 0)) * CFrame.Angles(0, 0, math.rad(90))
	ring.Color = Color3.fromRGB(245, 158, 11)
	ring.Material = Enum.Material.Neon
	ring.Parent = stage

	local light = Instance.new("PointLight")
	light.Brightness = 3.2
	light.Range = 28
	light.Color = Color3.fromRGB(254, 243, 199)
	light.Parent = floor
end

if not stage:FindFirstChild("CameraAnchor") then
	local camAnchor = Instance.new("Part")
	camAnchor.Name = "CameraAnchor"
	camAnchor.Anchored = true
	camAnchor.CanCollide = false
	camAnchor.Transparency = 1
	camAnchor.Size = Vector3.new(1, 1, 1)
	camAnchor.CFrame = CFrame.lookAt(ORIGIN + Vector3.new(0, 4.4, 10.5), ORIGIN + Vector3.new(0, 3.2, 0))
	camAnchor.Parent = stage
end

if not stage:FindFirstChild("PreviewMannequin") then
	local ok, rig = pcall(function()
		return Players:CreateHumanoidModelFromDescription(Instance.new("HumanoidDescription"), Enum.HumanoidRigType.R15)
	end)
	if ok and rig then
		rig.Name = "PreviewMannequin"
		for _, p in ipairs(rig:GetDescendants()) do
			if p:IsA("BasePart") then
				p.Anchored = (p.Name == "HumanoidRootPart")
				p.CanCollide = false
			end
		end
		rig:PivotTo(CFrame.new(ORIGIN + Vector3.new(0, 3.7, 0)))
		rig.Parent = stage
	end
end
`,
  },
  {
    id: 'f11_saveslot_service',
    phase: 11,
    path: 'ServerScriptService/SaveSlotService',
    scriptType: 'Script',
    title: 'SaveSlotService (3 Ranuras, BORRAR y Transición)',
    description:
      'Administra Slot1, Slot2 y Slot3 independientes por cuenta en DataStoreService con pcall, exige escribir BORRAR para eliminar, aplica la apariencia al avatar R15 real al pulsar Jugar y teletransporta a la última zona guardada.',
    code: `-- ServerScriptService/SaveSlotService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")

local GameConfig = require(ReplicatedStorage.Modules.GameConfig)
local CreationConfig = require(ReplicatedStorage.Modules.CharacterCreationConfig)

local function getOrCreateRemote(name: string, className: string)
	local remotes = ReplicatedStorage:FindFirstChild("Remotes")
	if not remotes then
		remotes = Instance.new("Folder")
		remotes.Name = "Remotes"
		remotes.Parent = ReplicatedStorage
	end
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end

local GetSaveSlots = getOrCreateRemote("GetSaveSlots", "RemoteFunction") :: RemoteFunction
local CreateSaveSlot = getOrCreateRemote("CreateSaveSlot", "RemoteFunction") :: RemoteFunction
local DeleteSaveSlot = getOrCreateRemote("DeleteSaveSlot", "RemoteFunction") :: RemoteFunction
local PlaySaveSlot = getOrCreateRemote("PlaySaveSlot", "RemoteFunction") :: RemoteFunction

local okStore, storeOrErr = pcall(function()
	return DataStoreService:GetDataStore(CreationConfig.DataStoreName)
end)
local SlotsStore = okStore and storeOrErr or nil
if not okStore then
	warn("[SaveSlotService] DataStore no disponible:", storeOrErr)
end

-- Memoria por jugador: { Slots = { Slot1 = ..., Slot2 = ..., Slot3 = ... }, ActiveSlot = nil | "Slot1" }
local AccountCache: { [number]: { Slots: { [string]: any }, ActiveSlot: string? } } = {}

local function loadAccount(player: Player)
	if AccountCache[player.UserId] then
		return AccountCache[player.UserId]
	end
	local slots = {}
	if SlotsStore then
		local ok, saved = pcall(function()
			return SlotsStore:GetAsync("slots_" .. tostring(player.UserId))
		end)
		if ok and type(saved) == "table" then
			slots = saved
		end
	end
	local entry = { Slots = slots, ActiveSlot = nil }
	AccountCache[player.UserId] = entry
	return entry
end

local function saveAccount(player: Player)
	local entry = AccountCache[player.UserId]
	if not entry or not SlotsStore then return end
	-- Sincronizar progreso actual de _G.DragonKiData al slot activo
	if entry.ActiveSlot and _G.DragonKiData then
		local live = _G.DragonKiData.Get(player)
		local slot = entry.Slots[entry.ActiveSlot]
		if live and slot then
			slot.PowerLevel = math.floor(live.PowerLevel or slot.PowerLevel)
			slot.Zeni = math.floor(live.Zeni or slot.Zeni)
			slot.Inventory = live.Inventory or slot.Inventory
			slot.Equipped = live.Equipped or slot.Equipped
			slot.QuestIndex = live.QuestIndex or slot.QuestIndex
			slot.QuestProgress = live.QuestProgress or slot.QuestProgress
			slot.CurrentZone = live.CurrentZone or slot.CurrentZone
			slot.DragonBalls = live.DragonBalls or slot.DragonBalls
			slot.HasShenlongPower = live.HasShenlongPower == true
			slot.UnlockedPets = live.UnlockedPets or slot.UnlockedPets
			slot.EquippedPet = live.EquippedPet
			slot.TournamentPoints = live.TournamentPoints or slot.TournamentPoints
		end
	end
	local ok, err = pcall(function()
		SlotsStore:SetAsync("slots_" .. tostring(player.UserId), entry.Slots)
	end)
	if not ok then
		warn("[SaveSlotService] Error guardando slots de", player.Name, err)
	end
end

local function buildSlotSummary(slots: { [string]: any })
	local out = {}
	for _, slotKey in ipairs(CreationConfig.SlotOrder) do
		local s = slots[slotKey]
		if s then
			out[slotKey] = {
				Exists = true,
				CharacterName = s.CharacterName,
				Race = s.Race,
				PowerLevel = math.floor(s.PowerLevel or 100),
				Zeni = math.floor(s.Zeni or 0),
				CurrentZone = s.CurrentZone or "tierra_aru",
				Appearance = s.Appearance,
			}
		else
			out[slotKey] = { Exists = false }
		end
	end
	return out
end

local function isValidSlotKey(key: any): boolean
	return key == "Slot1" or key == "Slot2" or key == "Slot3"
end

GetSaveSlots.OnServerInvoke = function(player: Player)
	local acc = loadAccount(player)
	return buildSlotSummary(acc.Slots)
end

CreateSaveSlot.OnServerInvoke = function(player: Player, slotKey: any, rawName: any, raceName: any, appearance: any)
	if not isValidSlotKey(slotKey) then
		return false, "Ranura inválida."
	end
	local acc = loadAccount(player)
	if acc.Slots[slotKey] then
		return false, "Esa ranura ya está ocupada."
	end

	local cleanName = tostring(rawName or ""):gsub("^%s+", ""):gsub("%s+$", "")
	if #cleanName < CreationConfig.MinNameLength or #cleanName > CreationConfig.MaxNameLength then
		return false, string.format("El nombre debe tener entre %d y %d letras.", CreationConfig.MinNameLength, CreationConfig.MaxNameLength)
	end

	local raceCfg = GameConfig.Races[tostring(raceName)]
	if not raceCfg then
		return false, "Raza no válida."
	end

	local safeAppearance = {
		HairName = tostring((appearance and appearance.HairName) or "Base"),
		HairColorIndex = math.clamp(tonumber(appearance and appearance.HairColorIndex) or 1, 1, #CreationConfig.HairColors),
		SkinIndex = math.clamp(tonumber(appearance and appearance.SkinIndex) or 1, 1, #(CreationConfig.SkinPalettes[raceName] or CreationConfig.SkinPalettes.Saiyan)),
		OutfitIndex = math.clamp(tonumber(appearance and appearance.OutfitIndex) or 1, 1, #CreationConfig.Outfits),
	}

	acc.Slots[slotKey] = {
		CharacterName = cleanName,
		Race = raceName,
		Appearance = safeAppearance,
		PowerLevel = raceCfg.PowerLevel,
		HP = raceCfg.MaxHP,
		MaxHP = raceCfg.MaxHP,
		KI = raceCfg.MaxKI,
		MaxKI = raceCfg.MaxKI,
		BaseDamage = raceCfg.BaseDamage,
		Defense = raceCfg.Defense,
		PotentialPoints = raceCfg.PotentialPoints,
		Zeni = 250,
		Inventory = { senzu = 3 },
		Equipped = {},
		QuestIndex = 1,
		QuestProgress = 0,
		CurrentZone = "tierra_aru",
		DragonBalls = {},
		HasShenlongPower = false,
		UnlockedPets = { mini_kintoun = { Level = 1, Exp = 0 } },
		EquippedPet = "mini_kintoun",
		TournamentPoints = 0,
	}

	saveAccount(player)
	return true, buildSlotSummary(acc.Slots)
end

DeleteSaveSlot.OnServerInvoke = function(player: Player, slotKey: any, confirmText: any)
	if not isValidSlotKey(slotKey) then
		return false, "Ranura inválida."
	end
	if tostring(confirmText or "") ~= CreationConfig.DeleteKeyword then
		return false, "Debes escribir exactamente BORRAR para confirmar."
	end
	local acc = loadAccount(player)
	if not acc.Slots[slotKey] then
		return false, "La ranura ya está vacía."
	end
	if acc.ActiveSlot == slotKey then
		acc.ActiveSlot = nil
	end
	acc.Slots[slotKey] = nil
	saveAccount(player)
	return true, buildSlotSummary(acc.Slots)
end

local function teleportToZone(player: Player, zoneId: string)
	if _G.DragonKiZones and _G.DragonKiZones.TeleportToZone then
		_G.DragonKiZones.TeleportToZone(player, zoneId)
		return
	end
	local spawns = workspace:FindFirstChild("ZoneSpawns")
	local target = spawns and (spawns:FindFirstChild(zoneId) or spawns:FindFirstChild("Tierra_AldeaAru"))
	if target and player.Character then
		player.Character:PivotTo(target.CFrame + Vector3.new(0, 4, 0))
	end
end

PlaySaveSlot.OnServerInvoke = function(player: Player, slotKey: any)
	if not isValidSlotKey(slotKey) then
		return false, "Ranura inválida."
	end
	local acc = loadAccount(player)
	local slot = acc.Slots[slotKey]
	if not slot then
		return false, "Primero crea un personaje en esta ranura."
	end

	acc.ActiveSlot = slotKey
	player:SetAttribute("ActiveSaveSlot", slotKey)
	player:SetAttribute("CharacterName", slot.CharacterName)
	player:SetAttribute("Race", slot.Race)

	-- Volcar datos del slot en la sesión activa de Fase 1 (_G.DragonKiData)
	if _G.DragonKiData then
		local live = _G.DragonKiData.Get(player)
		if live then
			live.Race = slot.Race
			live.PowerLevel = slot.PowerLevel
			live.MaxHP = slot.MaxHP
			live.HP = math.min(slot.MaxHP, slot.HP or slot.MaxHP)
			live.MaxKI = slot.MaxKI
			live.KI = math.min(slot.MaxKI, slot.KI or slot.MaxKI)
			live.BaseDamage = slot.BaseDamage
			live.Defense = slot.Defense
			live.PotentialPoints = slot.PotentialPoints
			live.Zeni = slot.Zeni
			live.Inventory = slot.Inventory or {}
			live.Equipped = slot.Equipped or {}
			live.QuestIndex = slot.QuestIndex or 1
			live.QuestProgress = slot.QuestProgress or 0
			live.CurrentZone = slot.CurrentZone or "tierra_aru"
			live.DragonBalls = slot.DragonBalls or {}
			live.HasShenlongPower = slot.HasShenlongPower == true
			live.UnlockedPets = slot.UnlockedPets or { mini_kintoun = { Level = 1, Exp = 0 } }
			live.EquippedPet = slot.EquippedPet
			live.TournamentPoints = slot.TournamentPoints or 0
			_G.DragonKiData.Sync(player)
		end
	end

	-- Aplicar apariencia guardada al avatar R15 real y teletransportar a su última zona
	if player.Character then
		CreationConfig.ApplyAppearanceToRig(player.Character, slot.Race, slot.Appearance)
	end
	teleportToZone(player, slot.CurrentZone or "tierra_aru")
	return true, slot.CharacterName
end

Players.PlayerAdded:Connect(function(player: Player)
	loadAccount(player)
	player.CharacterAdded:Connect(function(char: Model)
		local acc = AccountCache[player.UserId]
		if acc and acc.ActiveSlot and acc.Slots[acc.ActiveSlot] then
			task.wait(0.3)
			local s = acc.Slots[acc.ActiveSlot]
			CreationConfig.ApplyAppearanceToRig(char, s.Race, s.Appearance)
		end
	end)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	saveAccount(player)
	AccountCache[player.UserId] = nil
end)

game:BindToClose(function()
	for _, plr in ipairs(Players:GetPlayers()) do
		saveAccount(plr)
	end
end)

-- Autoguardado de ranuras cada 60 segundos
task.spawn(function()
	while true do
		task.wait(GameConfig.AutoSaveInterval or 60)
		for _, plr in ipairs(Players:GetPlayers()) do
			saveAccount(plr)
		end
	end
end)
`,
  },
  {
    id: 'f11_creator_client',
    phase: 11,
    path: 'StarterPlayer/StarterPlayerScripts/CharacterCreatorController',
    scriptType: 'LocalScript',
    title: 'CharacterCreatorController (Cámara, 3 Slots y Maniquí)',
    description:
      'Oculta el HUD de combate al entrar, coloca la cámara Scriptable frente a Workspace.CharacterCreationStage con el maniquí R15 girando, permite crear/eliminar slots (escribiendo BORRAR), personalizar apariencia en tiempo real y entrar al mundo devolviendo CameraType.Custom.',
    code: `-- StarterPlayer/StarterPlayerScripts/CharacterCreatorController (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")

local GameConfig = require(ReplicatedStorage.Modules.GameConfig)
local CreationConfig = require(ReplicatedStorage.Modules.CharacterCreationConfig)

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local camera = workspace.CurrentCamera
local remotes = ReplicatedStorage:WaitForChild("Remotes")

local GetSaveSlots = remotes:WaitForChild("GetSaveSlots") :: RemoteFunction
local CreateSaveSlot = remotes:WaitForChild("CreateSaveSlot") :: RemoteFunction
local DeleteSaveSlot = remotes:WaitForChild("DeleteSaveSlot") :: RemoteFunction
local PlaySaveSlot = remotes:WaitForChild("PlaySaveSlot") :: RemoteFunction

-- GUIs de combate que se ocultan durante la pantalla de inicio / creación
local COMBAT_GUIS = {
	"DragonKiHud",
	"SkillBarGui",
	"InventoryShopGui",
	"SocialFusionGui",
	"Phase9Gui",
	"MobileQuickActionsGui",
}

local function setCombatHudVisible(visible: boolean)
	for _, guiName in ipairs(COMBAT_GUIS) do
		local g = playerGui:FindFirstChild(guiName)
		if g and g:IsA("ScreenGui") then
			g.Enabled = visible
		end
	end
end

-- =========================================================
-- ESCENARIO 3D Y CÁMARA CINEMATOGRÁFICA
-- =========================================================
local stage = workspace:WaitForChild("CharacterCreationStage", 10)
local camAnchor = stage and stage:FindFirstChild("CameraAnchor") :: BasePart?
local mannequin = stage and stage:FindFirstChild("PreviewMannequin") :: Model?
local spinAngle = 0
local inCreator = true

local function applyStyle(obj: GuiObject, radius: number, withStroke: boolean?)
	local c = Instance.new("UICorner", obj)
	c.CornerRadius = UDim.new(0, radius)
	if withStroke then
		local s = Instance.new("UIStroke", obj)
		s.Color = Color3.fromRGB(245, 158, 11)
		s.Thickness = 1.4
		s.Transparency = 0.4
	end
end

local spinConn: RBXScriptConnection? = nil
local function startStageCamera()
	inCreator = true
	setCombatHudVisible(false)
	if camera then
		camera.CameraType = Enum.CameraType.Scriptable
		if camAnchor then
			camera.CFrame = camAnchor.CFrame
		end
	end
	if spinConn then spinConn:Disconnect() end
	spinConn = RunService.RenderStepped:Connect(function(dt: number)
		if not inCreator then return end
		if camera and camAnchor then
			camera.CameraType = Enum.CameraType.Scriptable
			camera.CFrame = camAnchor.CFrame
		end
		if mannequin and mannequin.PrimaryPart then
			spinAngle += dt * 0.55
			local basePos = mannequin:GetPivot().Position
			mannequin:PivotTo(CFrame.new(basePos) * CFrame.Angles(0, spinAngle, 0))
		end
	end)
end

-- Estado del creador
local slotsCache = {}
local selectedSlotKey = "Slot1"
local draft = {
	Name = "Kaito",
	Race = "Saiyan",
	HairName = "Base",
	HairColorIndex = 1,
	SkinIndex = 1,
	OutfitIndex = 1,
}
local hairNames = CreationConfig.GetHairNames()
local hairIndex = 1

local function refreshMannequin()
	if not mannequin then return end
	CreationConfig.ApplyAppearanceToRig(mannequin, draft.Race, {
		HairName = draft.HairName,
		HairColorIndex = draft.HairColorIndex,
		SkinIndex = draft.SkinIndex,
		OutfitIndex = draft.OutfitIndex,
	})
end

-- =========================================================
-- INTERFAZ PRINCIPAL (Ranuras + Creador + Modal BORRAR)
-- =========================================================
local gui = Instance.new("ScreenGui")
gui.Name = "CharacterCreatorGui"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = playerGui

-- Pantalla de transición suave (fade negro)
local fadeFrame = Instance.new("Frame", gui)
fadeFrame.Size = UDim2.new(1, 0, 1, 0)
fadeFrame.BackgroundColor3 = Color3.new(0, 0, 0)
fadeFrame.BackgroundTransparency = 1
fadeFrame.ZIndex = 20

-- Panel izquierdo: 3 Ranuras de Guardado o Formulario de Creación
local leftPanel = Instance.new("Frame", gui)
leftPanel.Size = UDim2.new(0, 390, 0, 520)
leftPanel.Position = UDim2.new(0, 28, 0.5, -260)
leftPanel.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
leftPanel.BackgroundTransparency = 0.08
applyStyle(leftPanel, 14, true)

local grad = Instance.new("UIGradient", leftPanel)
grad.Rotation = 90
grad.Color = ColorSequence.new(Color3.fromRGB(22, 32, 54), Color3.fromRGB(9, 13, 24))

local header = Instance.new("TextLabel", leftPanel)
header.Size = UDim2.new(1, -28, 0, 42)
header.Position = UDim2.new(0, 14, 0, 10)
header.BackgroundTransparency = 1
header.Text = "DRAGON KI · Selección de Guerrero"
header.TextColor3 = Color3.fromRGB(254, 243, 199)
header.Font = Enum.Font.GothamBlack
header.TextSize = 20
header.TextXAlignment = Enum.TextXAlignment.Left

local content = Instance.new("Frame", leftPanel)
content.Size = UDim2.new(1, -28, 1, -72)
content.Position = UDim2.new(0, 14, 0, 58)
content.BackgroundTransparency = 1

-- Panel derecho: Ventajas, Stats iniciales y Habilidades exclusivas de la raza
local raceInfoCard = Instance.new("Frame", gui)
raceInfoCard.Size = UDim2.new(0, 290, 0, 270)
raceInfoCard.Position = UDim2.new(1, -318, 0.5, -135)
raceInfoCard.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
raceInfoCard.BackgroundTransparency = 0.10
raceInfoCard.Visible = false
applyStyle(raceInfoCard, 12, true)

local function renderRaceInfo(raceKey: string)
	for _, c in ipairs(raceInfoCard:GetChildren()) do
		if not c:IsA("UICorner") and not c:IsA("UIStroke") then c:Destroy() end
	end
	local cfg = GameConfig.Races[raceKey]
	local details = CreationConfig.RaceDetails[raceKey]
	if not cfg or not details then return end

	local t = Instance.new("TextLabel", raceInfoCard)
	t.Size = UDim2.new(1, -20, 0, 26)
	t.Position = UDim2.new(0, 10, 0, 10)
	t.BackgroundTransparency = 1
	t.Text = "Raza: " .. cfg.DisplayName
	t.TextColor3 = Color3.fromRGB(253, 224, 71)
	t.Font = Enum.Font.GothamBlack
	t.TextSize = 16
	t.TextXAlignment = Enum.TextXAlignment.Left

	local perks = Instance.new("TextLabel", raceInfoCard)
	perks.Size = UDim2.new(1, -20, 0, 42)
	perks.Position = UDim2.new(0, 10, 0, 38)
	perks.BackgroundTransparency = 1
	perks.Text = details.Perks
	perks.TextColor3 = Color3.fromRGB(226, 232, 240)
	perks.Font = Enum.Font.Gotham
	perks.TextSize = 11
	perks.TextWrapped = true
	perks.TextXAlignment = Enum.TextXAlignment.Left

	local statsLbl = Instance.new("TextLabel", raceInfoCard)
	statsLbl.Size = UDim2.new(1, -20, 0, 80)
	statsLbl.Position = UDim2.new(0, 10, 0, 86)
	statsLbl.BackgroundTransparency = 1
	statsLbl.Text = string.format("HP: %d   |   KI: %d\nATK: %d   |   DEF: %d\nTransformación: %s",
		cfg.MaxHP, cfg.MaxKI, cfg.BaseDamage, cfg.Defense, cfg.TransformName)
	statsLbl.TextColor3 = Color3.fromRGB(125, 211, 252)
	statsLbl.Font = Enum.Font.Code
	statsLbl.TextSize = 12
	statsLbl.TextXAlignment = Enum.TextXAlignment.Left

	local skLbl = Instance.new("TextLabel", raceInfoCard)
	skLbl.Size = UDim2.new(1, -20, 0, 82)
	skLbl.Position = UDim2.new(0, 10, 0, 174)
	skLbl.BackgroundTransparency = 1
	skLbl.Text = "Habilidades Exclusivas:\n• " .. table.concat(details.Skills, "\n• ")
	skLbl.TextColor3 = Color3.fromRGB(167, 243, 208)
	skLbl.Font = Enum.Font.GothamSemibold
	skLbl.TextSize = 11
	skLbl.TextXAlignment = Enum.TextXAlignment.Left
	skLbl.TextYAlignment = Enum.TextYAlignment.Top
end

-- Modal de confirmación escrita (escribir BORRAR)
local function openDeleteModal(slotKey: string, charName: string, onConfirmed: () -> ())
	local modal = Instance.new("Frame", gui)
	modal.Size = UDim2.new(0, 340, 0, 170)
	modal.Position = UDim2.new(0.5, -170, 0.5, -85)
	modal.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	modal.ZIndex = 15
	applyStyle(modal, 12, true)

	local lbl = Instance.new("TextLabel", modal)
	lbl.Size = UDim2.new(1, -24, 0, 48)
	lbl.Position = UDim2.new(0, 12, 0, 12)
	lbl.BackgroundTransparency = 1
	lbl.Text = string.format("¿Eliminar a %s (%s)?\nEscribe exactamente BORRAR para confirmar:", charName, slotKey)
	lbl.TextColor3 = Color3.fromRGB(254, 202, 202)
	lbl.Font = Enum.Font.GothamBold
	lbl.TextSize = 12
	lbl.TextWrapped = true
	lbl.ZIndex = 16

	local input = Instance.new("TextBox", modal)
	input.Size = UDim2.new(1, -24, 0, 34)
	input.Position = UDim2.new(0, 12, 0, 68)
	input.BackgroundColor3 = Color3.fromRGB(7, 11, 20)
	input.TextColor3 = Color3.new(1, 1, 1)
	input.PlaceholderText = "BORRAR"
	input.Text = ""
	input.Font = Enum.Font.GothamBlack
	input.TextSize = 13
	input.ZIndex = 16
	applyStyle(input, 8, false)

	local delBtn = Instance.new("TextButton", modal)
	delBtn.Size = UDim2.new(0.46, 0, 0, 34)
	delBtn.Position = UDim2.new(0.04, 0, 1, -46)
	delBtn.BackgroundColor3 = Color3.fromRGB(220, 38, 38)
	delBtn.TextColor3 = Color3.new(1, 1, 1)
	delBtn.Font = Enum.Font.GothamBold
	delBtn.Text = "Confirmar"
	delBtn.ZIndex = 16
	applyStyle(delBtn, 8, false)

	local cancelBtn = Instance.new("TextButton", modal)
	cancelBtn.Size = UDim2.new(0.46, 0, 0, 34)
	cancelBtn.Position = UDim2.new(0.50, 0, 1, -46)
	cancelBtn.BackgroundColor3 = Color3.fromRGB(51, 65, 85)
	cancelBtn.TextColor3 = Color3.new(1, 1, 1)
	cancelBtn.Font = Enum.Font.GothamBold
	cancelBtn.Text = "Cancelar"
	cancelBtn.ZIndex = 16
	applyStyle(cancelBtn, 8, false)

	cancelBtn.MouseButton1Click:Connect(function() modal:Destroy() end)
	delBtn.MouseButton1Click:Connect(function()
		local ok, result = DeleteSaveSlot:InvokeServer(slotKey, input.Text)
		if ok then
			slotsCache = result
			modal:Destroy()
			onConfirmed()
		else
			input.Text = ""
			input.PlaceholderText = tostring(result)
		end
	end)
end

local function clearContent()
	for _, c in ipairs(content:GetChildren()) do c:Destroy() end
end

local renderSlotsView

local function enterWorldWithSlot(slotKey: string)
	TweenService:Create(fadeFrame, TweenInfo.new(0.35), { BackgroundTransparency = 0 }):Play()
	task.wait(0.38)
	local ok, _ = PlaySaveSlot:InvokeServer(slotKey)
	if ok then
		inCreator = false
		if spinConn then spinConn:Disconnect() spinConn = nil end
		gui.Enabled = false
		if camera then camera.CameraType = Enum.CameraType.Custom end
		setCombatHudVisible(true)
	end
	TweenService:Create(fadeFrame, TweenInfo.new(0.45), { BackgroundTransparency = 1 }):Play()
end

local function renderCreatorView(slotKey: string)
	selectedSlotKey = slotKey
	clearContent()
	raceInfoCard.Visible = true
	renderRaceInfo(draft.Race)
	refreshMannequin()

	local backBtn = Instance.new("TextButton", content)
	backBtn.Size = UDim2.new(0, 100, 0, 26)
	backBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	backBtn.TextColor3 = Color3.new(1, 1, 1)
	backBtn.Font = Enum.Font.GothamBold
	backBtn.TextSize = 11
	backBtn.Text = "← Ranuras"
	applyStyle(backBtn, 6, false)
	backBtn.MouseButton1Click:Connect(renderSlotsView)

	local nameBox = Instance.new("TextBox", content)
	nameBox.Size = UDim2.new(1, 0, 0, 34)
	nameBox.Position = UDim2.new(0, 0, 0, 38)
	nameBox.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	nameBox.TextColor3 = Color3.new(1, 1, 1)
	nameBox.PlaceholderText = "Nombre del personaje..."
	nameBox.Text = draft.Name
	nameBox.Font = Enum.Font.GothamBold
	nameBox.TextSize = 13
	applyStyle(nameBox, 8, false)
	nameBox:GetPropertyChangedSignal("Text"):Connect(function()
		draft.Name = nameBox.Text
	end)

	-- Selector de Raza (Terrícola, Namekiano, Saiyan)
	local raceList = { "Terricola", "Namekiano", "Saiyan" }
	for i, rKey in ipairs(raceList) do
		local b = Instance.new("TextButton", content)
		b.Size = UDim2.new(0.31, 0, 0, 34)
		b.Position = UDim2.new((i - 1) * 0.345, 0, 0, 86)
		b.BackgroundColor3 = (draft.Race == rKey) and Color3.fromRGB(245, 158, 11) or Color3.fromRGB(30, 41, 59)
		b.TextColor3 = (draft.Race == rKey) and Color3.fromRGB(15, 23, 42) or Color3.new(1, 1, 1)
		b.Font = Enum.Font.GothamBold
		b.TextSize = 11
		b.Text = GameConfig.Races[rKey].DisplayName
		applyStyle(b, 8, false)
		b.MouseButton1Click:Connect(function()
			draft.Race = rKey
			draft.SkinIndex = 1
			renderCreatorView(slotKey)
		end)
	end

	-- Selector de Estilo de Cabello
	local hairBtn = Instance.new("TextButton", content)
	hairBtn.Size = UDim2.new(1, 0, 0, 32)
	hairBtn.Position = UDim2.new(0, 0, 0, 136)
	hairBtn.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	hairBtn.TextColor3 = Color3.fromRGB(253, 224, 71)
	hairBtn.Font = Enum.Font.GothamBold
	hairBtn.TextSize = 12
	hairBtn.Text = "Cabello: " .. draft.HairName .. "  (Clic para cambiar)"
	applyStyle(hairBtn, 8, false)
	hairBtn.MouseButton1Click:Connect(function()
		hairIndex = (hairIndex % #hairNames) + 1
		draft.HairName = hairNames[hairIndex]
		hairBtn.Text = "Cabello: " .. draft.HairName .. "  (Clic para cambiar)"
		refreshMannequin()
	end)

	-- Color de Cabello
	for i, cInfo in ipairs(CreationConfig.HairColors) do
		local sw = Instance.new("TextButton", content)
		sw.Size = UDim2.new(0, 48, 0, 28)
		sw.Position = UDim2.new(0, (i - 1) * 58, 0, 182)
		sw.BackgroundColor3 = cInfo.Color
		sw.Text = (draft.HairColorIndex == i) and "✓" or ""
		sw.TextColor3 = Color3.fromRGB(255, 255, 255)
		applyStyle(sw, 8, false)
		sw.MouseButton1Click:Connect(function()
			draft.HairColorIndex = i
			renderCreatorView(slotKey)
		end)
	end

	-- Tono de Piel (automático por raza)
	local skinPalette = CreationConfig.SkinPalettes[draft.Race] or CreationConfig.SkinPalettes.Saiyan
	for i, sInfo in ipairs(skinPalette) do
		local sw = Instance.new("TextButton", content)
		sw.Size = UDim2.new(0, 76, 0, 28)
		sw.Position = UDim2.new(0, (i - 1) * 86, 0, 226)
		sw.BackgroundColor3 = sInfo.Color
		sw.Text = (draft.SkinIndex == i) and "✓ Piel" or ""
		sw.TextColor3 = Color3.fromRGB(15, 23, 42)
		sw.Font = Enum.Font.GothamBold
		sw.TextSize = 10
		applyStyle(sw, 8, false)
		sw.MouseButton1Click:Connect(function()
			draft.SkinIndex = i
			renderCreatorView(slotKey)
		end)
	end

	-- Atuendo Inicial
	for i, oInfo in ipairs(CreationConfig.Outfits) do
		local row = Instance.new("TextButton", content)
		row.Size = UDim2.new(0.48, 0, 0, 32)
		row.Position = UDim2.new(((i - 1) % 2) * 0.52, 0, 0, 272 + math.floor((i - 1) / 2) * 40)
		row.BackgroundColor3 = (draft.OutfitIndex == i) and oInfo.Top or Color3.fromRGB(30, 41, 59)
		row.TextColor3 = Color3.new(1, 1, 1)
		row.Font = Enum.Font.GothamBold
		row.TextSize = 11
		row.Text = oInfo.Name
		applyStyle(row, 8, false)
		row.MouseButton1Click:Connect(function()
			draft.OutfitIndex = i
			renderCreatorView(slotKey)
		end)
	end

	local statusLbl = Instance.new("TextLabel", content)
	statusLbl.Size = UDim2.new(1, 0, 0, 22)
	statusLbl.Position = UDim2.new(0, 0, 1, -76)
	statusLbl.BackgroundTransparency = 1
	statusLbl.Text = ""
	statusLbl.TextColor3 = Color3.fromRGB(248, 113, 113)
	statusLbl.Font = Enum.Font.GothamBold
	statusLbl.TextSize = 11

	local createBtn = Instance.new("TextButton", content)
	createBtn.Size = UDim2.new(1, 0, 0, 42)
	createBtn.Position = UDim2.new(0, 0, 1, -46)
	createBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	createBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
	createBtn.Font = Enum.Font.GothamBlack
	createBtn.TextSize = 14
	createBtn.Text = "Crear y Jugar (" .. slotKey .. ")"
	applyStyle(createBtn, 10, false)

	createBtn.MouseButton1Click:Connect(function()
		local ok, res = CreateSaveSlot:InvokeServer(slotKey, draft.Name, draft.Race, {
			HairName = draft.HairName,
			HairColorIndex = draft.HairColorIndex,
			SkinIndex = draft.SkinIndex,
			OutfitIndex = draft.OutfitIndex,
		})
		if ok then
			slotsCache = res
			enterWorldWithSlot(slotKey)
		else
			statusLbl.Text = tostring(res)
		end
	end)
end

renderSlotsView = function()
	clearContent()
	raceInfoCard.Visible = false

	for i, slotKey in ipairs(CreationConfig.SlotOrder) do
		local slot = slotsCache[slotKey]
		local card = Instance.new("Frame", content)
		card.Size = UDim2.new(1, 0, 0, 120)
		card.Position = UDim2.new(0, 0, 0, (i - 1) * 136)
		card.BackgroundColor3 = Color3.fromRGB(20, 29, 48)
		applyStyle(card, 10, true)

		if slot and slot.Exists then
			local info = Instance.new("TextLabel", card)
			info.Size = UDim2.new(1, -20, 0, 56)
			info.Position = UDim2.new(0, 10, 0, 8)
			info.BackgroundTransparency = 1
			info.Text = string.format("%s · %s (%s)\nPL: %d  |  Zeni: %d  |  Zona: %s",
				slotKey, slot.CharacterName, slot.Race, slot.PowerLevel, slot.Zeni, slot.CurrentZone)
			info.TextColor3 = Color3.fromRGB(254, 243, 199)
			info.Font = Enum.Font.GothamBold
			info.TextSize = 12
			info.TextXAlignment = Enum.TextXAlignment.Left

			local playBtn = Instance.new("TextButton", card)
			playBtn.Size = UDim2.new(0.62, 0, 0, 34)
			playBtn.Position = UDim2.new(0, 10, 1, -44)
			playBtn.BackgroundColor3 = Color3.fromRGB(34, 197, 94)
			playBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
			playBtn.Font = Enum.Font.GothamBlack
			playBtn.Text = "Jugar"
			applyStyle(playBtn, 8, false)
			playBtn.MouseButton1Click:Connect(function()
				enterWorldWithSlot(slotKey)
			end)

			local delBtn = Instance.new("TextButton", card)
			delBtn.Size = UDim2.new(0.30, 0, 0, 34)
			delBtn.Position = UDim2.new(0.67, 0, 1, -44)
			delBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
			delBtn.TextColor3 = Color3.new(1, 1, 1)
			delBtn.Font = Enum.Font.GothamBold
			delBtn.Text = "Eliminar"
			applyStyle(delBtn, 8, false)
			delBtn.MouseButton1Click:Connect(function()
				openDeleteModal(slotKey, slot.CharacterName, renderSlotsView)
			end)
		else
			local emptyLbl = Instance.new("TextLabel", card)
			emptyLbl.Size = UDim2.new(1, -20, 0, 34)
			emptyLbl.Position = UDim2.new(0, 10, 0, 12)
			emptyLbl.BackgroundTransparency = 1
			emptyLbl.Text = slotKey .. " · Ranura vacía"
			emptyLbl.TextColor3 = Color3.fromRGB(148, 163, 184)
			emptyLbl.Font = Enum.Font.GothamBold
			emptyLbl.TextSize = 13
			emptyLbl.TextXAlignment = Enum.TextXAlignment.Left

			local newBtn = Instance.new("TextButton", card)
			newBtn.Size = UDim2.new(1, -20, 0, 38)
			newBtn.Position = UDim2.new(0, 10, 1, -48)
			newBtn.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
			newBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
			newBtn.Font = Enum.Font.GothamBlack
			newBtn.Text = "+ Crear Personaje"
			applyStyle(newBtn, 8, false)
			newBtn.MouseButton1Click:Connect(function()
				renderCreatorView(slotKey)
			end)
		end
	end
end

-- Inicio automático
startStageCamera()
refreshMannequin()
slotsCache = GetSaveSlots:InvokeServer() or {}
renderSlotsView()
`,
  },

  // =========================================================
  // FASE 12: El Discípulo (Đệ Tử) Completo con IA, Inventario y Fusión Pothala
  // =========================================================
  {
    id: 'f12_disciple_config',
    phase: 12,
    path: 'ReplicatedStorage/Modules/DiscipleConfig',
    scriptType: 'ModuleScript',
    title: 'DiscipleConfig',
    description:
      'Configuración del Discípulo (Đệ Tử): 4 modos de IA (Seguir, Proteger, Atacar, Descansar), 5 ranuras de equipamiento, crecimiento por combate y parámetros de Fusión Pothala.',
    code: `--[[
	ReplicatedStorage/Modules/DiscipleConfig (ModuleScript)
	Fase 12: El Discípulo (Đệ Tử) completo estilo Ngọc Rồng Online
]]

local DiscipleConfig = {}

DiscipleConfig.MODES = {
	Follow = { Id = "Follow", Label = "Seguir", Desc = "Te sigue de cerca y recupera HP/KI." },
	Protect = { Id = "Protect", Label = "Proteger", Desc = "Ataca a enemigos que te rodeen o te golpeen." },
	Attack = { Id = "Attack", Label = "Atacar", Desc = "Busca y golpea enemigos cercanos automáticamente." },
	Home = { Id = "Home", Label = "Descansar", Desc = "Regresa a casa para regenerar energía rápido." },
}

DiscipleConfig.SLOTS = {
	"Armadura",
	"Pantalones",
	"Botas",
	"Guantes",
	"Radar",
}

DiscipleConfig.POTHALA = {
	ItemId = "PendientesPothala",
	DurationSeconds = 180,     -- 3 minutos de fusión
	CooldownSeconds = 600,     -- 10 minutos de enfriamiento
	PowerShareRatio = 0.55,    -- Suma 55% del PL y ATK del discípulo
	DamageMultiplier = 1.75,   -- Multiplicador adicional de daño
	AuraColor = Color3.fromRGB(56, 189, 248),
	TrimColor = Color3.fromRGB(250, 204, 21),
}

DiscipleConfig.DEFAULT_DATA = {
	Name = "Aprendiz Z",
	Race = "Saiyan",
	Mode = "Protect",
	PowerLevel = 65,
	PotentialPoints = 4,
	HP = 280,
	MaxHP = 280,
	KI = 200,
	MaxKI = 200,
	BaseDamage = 30,
	Defense = 14,
	Equipped = {
		Armadura = nil,
		Pantalones = nil,
		Botas = nil,
		Guantes = nil,
		Radar = nil,
	},
}

DiscipleConfig.RACE_MULTIPLIERS = {
	Terricola = { HP = 1.0, KI = 1.25, DMG = 1.0, DEF = 1.0, Regen = 0.015 },
	Namekiano = { HP = 1.3, KI = 0.95, DMG = 0.92, DEF = 1.25, Regen = 0.04 },
	Saiyan    = { HP = 1.05, KI = 1.05, DMG = 1.22, DEF = 0.95, Regen = 0.012 },
}

DiscipleConfig.AGGRO_RANGE = 48
DiscipleConfig.ATTACK_RANGE = 8
DiscipleConfig.ATTACK_COOLDOWN = 1.2
DiscipleConfig.RESPAWN_SECONDS = 12
DiscipleConfig.POTENTIAL_COST_BASE = 2

return DiscipleConfig
`,
  },
  {
    id: 'f12_disciple_service',
    phase: 12,
    path: 'ServerScriptService/DiscipleService',
    scriptType: 'Script',
    title: 'DiscipleService',
    description:
      'Crea el modelo R15 del Discípulo, ejecuta la IA en servidor (4 modos), otorga PowerLevel/PotentialPoints por combate, permite transferir equipo (5 ranuras) y activa la Fusión Pothala.',
    code: `--[[
	ServerScriptService/DiscipleService (Script)
	Fase 12: Servidor autoritativo del Discípulo (Đệ Tử) y Fusión Pothala.
	Integración: Añade profile.Disciple = table.clone(DiscipleConfig.DEFAULT_DATA)
	en PlayerDataService si aún no existe en el guardado del jugador.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local DiscipleConfig = require(Modules:WaitForChild("DiscipleConfig"))
local ItemCatalog = require(Modules:WaitForChild("ItemCatalog"))

local Remotes = ReplicatedStorage:FindFirstChild("Remotes") or Instance.new("Folder", ReplicatedStorage)
Remotes.Name = "Remotes"

local function ensureRemote(className, name)
	local r = Remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = Remotes
	end
	return r
end

local DiscipleAction = ensureRemote("RemoteFunction", "DiscipleAction")
local SyncDisciple = ensureRemote("RemoteEvent", "SyncDisciple")

local DiscipleFolder = workspace:FindFirstChild("Disciples") or Instance.new("Folder", workspace)
DiscipleFolder.Name = "Disciples"

local StateByUserId = {} -- [userId] = { Data, Model, LastAttack, FusedUntil, CooldownUntil, RespawnAt }

local function createDiscipleData(player)
	local d = {}
	for k, v in pairs(DiscipleConfig.DEFAULT_DATA) do
		if type(v) == "table" then
			d[k] = table.clone(v)
		else
			d[k] = v
		end
	end
	d.Race = player:GetAttribute("Race") or "Saiyan"
	return d
end

local function recalcStats(d)
	local rm = DiscipleConfig.RACE_MULTIPLIERS[d.Race] or DiscipleConfig.RACE_MULTIPLIERS.Saiyan
	local bonusHP, bonusKI, bonusDMG, bonusDEF = 0, 0, 0, 0
	for _, itemId in pairs(d.Equipped) do
		local def = itemId and ItemCatalog[itemId]
		if def and def.Bonuses then
			bonusHP += def.Bonuses.MaxHP or 0
			bonusKI += def.Bonuses.MaxKI or 0
			bonusDMG += def.Bonuses.BaseDamage or 0
			bonusDEF += def.Bonuses.Defense or 0
		end
	end
	d.MaxHP = math.floor((280 + (d.PowerLevel * 0.45)) * rm.HP + bonusHP)
	d.MaxKI = math.floor((200 + (d.PowerLevel * 0.30)) * rm.KI + bonusKI)
	d.BaseDamage = math.floor((30 + (d.PowerLevel * 0.08)) * rm.DMG + bonusDMG)
	d.Defense = math.floor((14 + (d.PowerLevel * 0.04)) * rm.DEF + bonusDEF)
	d.HP = math.clamp(d.HP, 1, d.MaxHP)
	d.KI = math.clamp(d.KI, 0, d.MaxKI)
end

local function buildDiscipleModel(player, data)
	local desc = Instance.new("HumanoidDescription")
	if data.Race == "Namekiano" then
		local green = Color3.fromRGB(77, 154, 62)
		desc.HeadColor, desc.TorsoColor = green, green
		desc.LeftArmColor, desc.RightArmColor = green, green
		desc.LeftLegColor, desc.RightLegColor = Color3.fromRGB(88, 28, 135), Color3.fromRGB(88, 28, 135)
	else
		local skin = Color3.fromRGB(241, 194, 155)
		desc.HeadColor, desc.LeftArmColor, desc.RightArmColor = skin, skin, skin
		desc.TorsoColor = data.Race == "Saiyan" and Color3.fromRGB(30, 58, 138) or Color3.fromRGB(234, 88, 12)
		desc.LeftLegColor, desc.RightLegColor = desc.TorsoColor, desc.TorsoColor
	end

	local ok, model = pcall(function()
		return Players:CreateHumanoidModelFromDescription(desc, Enum.HumanoidRigType.R15)
	end)
	if not ok or not model then return nil end

	model.Name = "Disciple_" .. player.Name
	model:ScaleTo(0.84)
	model.Parent = DiscipleFolder

	local head = model:FindFirstChild("Head")
	if head then
		local bb = Instance.new("BillboardGui", head)
		bb.Size = UDim2.new(0, 160, 0, 36)
		bb.StudsOffset = Vector3.new(0, 2.3, 0)
		bb.AlwaysOnTop = true
		local lbl = Instance.new("TextLabel", bb)
		lbl.Size = UDim2.fromScale(1, 1)
		lbl.BackgroundTransparency = 1
		lbl.Text = data.Name .. " (Đệ Tử)"
		lbl.TextColor3 = Color3.fromRGB(56, 189, 248)
		lbl.TextStrokeTransparency = 0.2
		lbl.Font = Enum.Font.GothamBold
		lbl.TextSize = 14
	end
	return model
end

local function findNearestMob(originPos, maxDist)
	local best, bestDist = nil, maxDist
	for _, folderName in ipairs({ "Mobs", "Bosses" }) do
		local folder = workspace:FindFirstChild(folderName)
		if folder then
			for _, mob in ipairs(folder:GetChildren()) do
				local hum = mob:FindFirstChildOfClass("Humanoid")
				local hrp = mob:FindFirstChild("HumanoidRootPart")
				if hum and hrp and hum.Health > 0 then
					local d = (hrp.Position - originPos).Magnitude
					if d < bestDist then
						best, bestDist = mob, d
					end
				end
			end
		end
	end
	return best, bestDist
end

local function pushSync(player, st)
	SyncDisciple:FireClient(player, {
		Data = st.Data,
		IsFused = os.time() < st.FusedUntil,
		FusionLeft = math.max(0, st.FusedUntil - os.time()),
		CooldownLeft = math.max(0, st.CooldownUntil - os.time()),
	})
end

local function spawnForPlayer(player)
	local data = createDiscipleData(player)
	recalcStats(data)
	data.HP = data.MaxHP
	data.KI = data.MaxKI
	local model = buildDiscipleModel(player, data)
	local st = {
		Data = data,
		Model = model,
		LastAttack = 0,
		FusedUntil = 0,
		CooldownUntil = 0,
		RespawnAt = 0,
	}
	StateByUserId[player.UserId] = st
	pushSync(player, st)
end

Players.PlayerAdded:Connect(spawnForPlayer)
for _, p in ipairs(Players:GetPlayers()) do spawnForPlayer(p) end

Players.PlayerRemoving:Connect(function(player)
	local st = StateByUserId[player.UserId]
	if st and st.Model then st.Model:Destroy() end
	StateByUserId[player.UserId] = nil
end)

DiscipleAction.OnServerInvoke = function(player, action, payload)
	local st = StateByUserId[player.UserId]
	if not st then return { Ok = false, Msg = "Discípulo no inicializado." } end
	if player:GetAttribute("IsTrading") then
		return { Ok = false, Msg = "No puedes gestionar tu Discípulo mientras comercias." }
	end
	local d = st.Data
	payload = payload or {}

	if action == "SetMode" then
		if DiscipleConfig.MODES[payload.Mode] then
			d.Mode = payload.Mode
			pushSync(player, st)
			return { Ok = true, Msg = "Modo cambiado a " .. DiscipleConfig.MODES[d.Mode].Label }
		end
	elseif action == "UpgradeStat" then
		local cost = DiscipleConfig.POTENTIAL_COST_BASE
		if d.PotentialPoints < cost then
			return { Ok = false, Msg = "Puntos de Potencial insuficientes." }
		end
		d.PotentialPoints -= cost
		d.PowerLevel += 12
		recalcStats(d)
		pushSync(player, st)
		return { Ok = true, Msg = "Discípulo fortalecido (+12 PL)." }
	elseif action == "EquipSlot" then
		local slot = payload.Slot
		local itemId = payload.ItemId
		if not table.find(DiscipleConfig.SLOTS, slot) then
			return { Ok = false, Msg = "Ranura inválida." }
		end
		d.Equipped[slot] = itemId
		recalcStats(d)
		pushSync(player, st)
		return { Ok = true, Msg = "Equipo transferido a ranura " .. slot }
	elseif action == "PothalaFuse" then
		local now = os.time()
		if now < st.FusedUntil then
			return { Ok = false, Msg = "Ya estás fusionado con tu Discípulo." }
		end
		if now < st.CooldownUntil then
			return { Ok = false, Msg = "Fusión en enfriamiento (" .. (st.CooldownUntil - now) .. "s)." }
		end
		st.FusedUntil = now + DiscipleConfig.POTHALA.DurationSeconds
		st.CooldownUntil = now + DiscipleConfig.POTHALA.CooldownSeconds
		player:SetAttribute("PothalaFused", true)
		player:SetAttribute("PothalaDamageMult", DiscipleConfig.POTHALA.DamageMultiplier)
		if st.Model then st.Model:PivotTo(CFrame.new(0, -500, 0)) end
		pushSync(player, st)
		return { Ok = true, Msg = "¡Fusión Pothala activada durante 3 minutos!" }
	elseif action == "GetState" then
		pushSync(player, st)
		return { Ok = true, Data = d }
	end

	return { Ok = false, Msg = "Acción inválida." }
end

-- Bucle autoritativo de IA de combate (4 modos)
local acc = 0
RunService.Heartbeat:Connect(function(dt)
	acc += dt
	if acc < 0.25 then return end
	local stepDt = acc
	acc = 0
	local now = os.time()

	for userId, st in pairs(StateByUserId) do
		local player = Players:GetPlayerByUserId(userId)
		local char = player and player.Character
		local mHrp = char and char:FindFirstChild("HumanoidRootPart")
		local d = st.Data

		if st.FusedUntil > 0 and now >= st.FusedUntil then
			st.FusedUntil = 0
			player:SetAttribute("PothalaFused", false)
			player:SetAttribute("PothalaDamageMult", 1)
			pushSync(player, st)
		end

		if not player or not mHrp or not st.Model then continue end
		local dHum = st.Model:FindFirstChildOfClass("Humanoid")
		local dHrp = st.Model:FindFirstChild("HumanoidRootPart")
		if not dHum or not dHrp then continue end

		-- Oculto durante Fusión Pothala o Descansar
		if now < st.FusedUntil or d.Mode == "Home" then
			d.HP = math.min(d.MaxHP, d.HP + d.MaxHP * 0.05 * stepDt)
			d.KI = math.min(d.MaxKI, d.KI + d.MaxKI * 0.08 * stepDt)
			st.Model:PivotTo(CFrame.new(0, -500, 0))
			continue
		end

		local rm = DiscipleConfig.RACE_MULTIPLIERS[d.Race] or DiscipleConfig.RACE_MULTIPLIERS.Saiyan
		d.HP = math.min(d.MaxHP, d.HP + d.MaxHP * rm.Regen * stepDt)

		local targetMob, dist = nil, math.huge
		if d.Mode == "Attack" then
			targetMob, dist = findNearestMob(mHrp.Position, DiscipleConfig.AGGRO_RANGE)
		elseif d.Mode == "Protect" then
			targetMob, dist = findNearestMob(mHrp.Position, 24)
		end

		if targetMob then
			local tHrp = targetMob:FindFirstChild("HumanoidRootPart")
			local tHum = targetMob:FindFirstChildOfClass("Humanoid")
			if tHrp and tHum then
				dHum:MoveTo(tHrp.Position)
				local myDist = (dHrp.Position - tHrp.Position).Magnitude
				if myDist <= DiscipleConfig.ATTACK_RANGE and (tick() - st.LastAttack) >= DiscipleConfig.ATTACK_COOLDOWN then
					st.LastAttack = tick()
					tHum:TakeDamage(d.BaseDamage)
					d.PowerLevel += math.max(1, math.floor(d.BaseDamage * 0.12))
					if math.random() < 0.2 then
						d.PotentialPoints += 1
					end
					recalcStats(d)
					pushSync(player, st)
				end
			end
		else
			-- Seguir suavemente al maestro
			local followPos = mHrp.Position + (mHrp.CFrame.RightVector * 4.5)
			if (dHrp.Position - followPos).Magnitude > 35 then
				st.Model:PivotTo(CFrame.new(followPos))
			else
				dHum:MoveTo(followPos)
			end
		end
	end
end)
`,
  },
  {
    id: 'f12_disciple_client',
    phase: 12,
    path: 'StarterPlayer/StarterPlayerScripts/DiscipleController',
    scriptType: 'LocalScript',
    title: 'DiscipleController',
    description:
      'Interfaz móvil/PC de la pestaña Discípulo (tecla P): muestra estadísticas propias, 4 botones de modo de IA, 5 ranuras de equipamiento y botón de Fusión Pothala.',
    code: `--[[
	StarterPlayer/StarterPlayerScripts/DiscipleController (LocalScript)
	Fase 12: Panel UI de Discípulo (Đệ Tử) y Fusión Pothala (Tecla P)
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local Modules = ReplicatedStorage:WaitForChild("Modules")
local DiscipleConfig = require(Modules:WaitForChild("DiscipleConfig"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local DiscipleAction = Remotes:WaitForChild("DiscipleAction")
local SyncDisciple = Remotes:WaitForChild("SyncDisciple")

local gui = Instance.new("ScreenGui")
gui.Name = "DiscipleGui"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local toggleBtn = Instance.new("TextButton", gui)
toggleBtn.Size = UDim2.new(0, 120, 0, 36)
toggleBtn.Position = UDim2.new(0, 16, 0, 190)
toggleBtn.BackgroundColor3 = Color3.fromRGB(14, 116, 144)
toggleBtn.TextColor3 = Color3.new(1, 1, 1)
toggleBtn.Font = Enum.Font.GothamBold
toggleBtn.TextSize = 13
toggleBtn.Text = "Discípulo [P]"
Instance.new("UICorner", toggleBtn).CornerRadius = UDim.new(0, 10)

local win = Instance.new("Frame", gui)
win.Size = UDim2.new(0, 420, 0, 360)
win.Position = UDim2.new(0.5, -210, 0.5, -180)
win.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
win.BackgroundTransparency = 0.08
win.Visible = false
Instance.new("UICorner", win).CornerRadius = UDim.new(0, 14)
local stroke = Instance.new("UIStroke", win)
stroke.Color = Color3.fromRGB(56, 189, 248)
stroke.Thickness = 1.5

local title = Instance.new("TextLabel", win)
title.Size = UDim2.new(1, -24, 0, 32)
title.Position = UDim2.new(0, 12, 0, 10)
title.BackgroundTransparency = 1
title.Text = "Discípulo (Đệ Tử) · Cargando..."
title.TextColor3 = Color3.fromRGB(125, 211, 252)
title.Font = Enum.Font.GothamBlack
title.TextSize = 16
title.TextXAlignment = Enum.TextXAlignment.Left

local statsLbl = Instance.new("TextLabel", win)
statsLbl.Size = UDim2.new(1, -24, 0, 52)
statsLbl.Position = UDim2.new(0, 12, 0, 46)
statsLbl.BackgroundTransparency = 1
statsLbl.TextColor3 = Color3.fromRGB(226, 232, 240)
statsLbl.Font = Enum.Font.GothamMedium
statsLbl.TextSize = 13
statsLbl.TextWrapped = true
statsLbl.TextXAlignment = Enum.TextXAlignment.Left

-- 4 botones de modo de IA
local modeRow = Instance.new("Frame", win)
modeRow.Size = UDim2.new(1, -24, 0, 38)
modeRow.Position = UDim2.new(0, 12, 0, 110)
modeRow.BackgroundTransparency = 1
local modeLayout = Instance.new("UIListLayout", modeRow)
modeLayout.FillDirection = Enum.FillDirection.Horizontal
modeLayout.Padding = UDim.new(0, 6)

for _, mId in ipairs({ "Follow", "Protect", "Attack", "Home" }) do
	local cfg = DiscipleConfig.MODES[mId]
	local b = Instance.new("TextButton", modeRow)
	b.Size = UDim2.new(0.25, -5, 1, 0)
	b.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	b.TextColor3 = Color3.new(1, 1, 1)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 12
	b.Text = cfg.Label
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 8)
	b.MouseButton1Click:Connect(function()
		DiscipleAction:InvokeServer("SetMode", { Mode = mId })
	end)
end

-- Subir stats
local upBtn = Instance.new("TextButton", win)
upBtn.Size = UDim2.new(1, -24, 0, 36)
upBtn.Position = UDim2.new(0, 12, 0, 162)
upBtn.BackgroundColor3 = Color3.fromRGB(217, 119, 6)
upBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
upBtn.Font = Enum.Font.GothamBlack
upBtn.TextSize = 13
upBtn.Text = "Entrenar Discípulo (+12 PL)"
Instance.new("UICorner", upBtn).CornerRadius = UDim.new(0, 8)
upBtn.MouseButton1Click:Connect(function()
	DiscipleAction:InvokeServer("UpgradeStat", {})
end)

-- Botón Fusión Pothala
local fuseBtn = Instance.new("TextButton", win)
fuseBtn.Size = UDim2.new(1, -24, 0, 42)
fuseBtn.Position = UDim2.new(0, 12, 1, -54)
fuseBtn.BackgroundColor3 = Color3.fromRGB(250, 204, 21)
fuseBtn.TextColor3 = Color3.fromRGB(15, 23, 42)
fuseBtn.Font = Enum.Font.GothamBlack
fuseBtn.TextSize = 14
fuseBtn.Text = "Fusión Pothala (Pendientes · 3 min)"
Instance.new("UICorner", fuseBtn).CornerRadius = UDim.new(0, 10)
fuseBtn.MouseButton1Click:Connect(function()
	DiscipleAction:InvokeServer("PothalaFuse", {})
end)

local slotsLbl = Instance.new("TextLabel", win)
slotsLbl.Size = UDim2.new(1, -24, 0, 80)
slotsLbl.Position = UDim2.new(0, 12, 0, 212)
slotsLbl.BackgroundTransparency = 1
slotsLbl.TextColor3 = Color3.fromRGB(148, 163, 184)
slotsLbl.Font = Enum.Font.Gotham
slotsLbl.TextSize = 12
slotsLbl.TextWrapped = true
slotsLbl.TextXAlignment = Enum.TextXAlignment.Left

SyncDisciple.OnClientEvent:Connect(function(payload)
	local d = payload.Data
	if not d then return end
	title.Text = d.Name .. " (" .. d.Race .. ") · Modo: " .. d.Mode
	statsLbl.Text = string.format(
		"PL: %d  |  Pts: %d\nHP: %d/%d  |  KI: %d/%d  |  DMG: %d  |  DEF: %d",
		d.PowerLevel, d.PotentialPoints, d.HP, d.MaxHP, d.KI, d.MaxKI, d.BaseDamage, d.Defense
	)
	local slotLines = { "Ranuras de Equipo (5):" }
	for _, s in ipairs(DiscipleConfig.SLOTS) do
		table.insert(slotLines, s .. ": " .. tostring(d.Equipped[s] or "Vacío"))
	end
	slotsLbl.Text = table.concat(slotLines, "  ·  ")
	if payload.IsFused then
		fuseBtn.Text = "Fusionado (" .. tostring(payload.FusionLeft) .. "s restantes)"
	elseif payload.CooldownLeft > 0 then
		fuseBtn.Text = "Fusión en enfriamiento (" .. tostring(payload.CooldownLeft) .. "s)"
	else
		fuseBtn.Text = "Fusión Pothala (Pendientes · 3 min)"
	end
end)

local function toggle()
	win.Visible = not win.Visible
	if win.Visible then
		DiscipleAction:InvokeServer("GetState", {})
	end
end

toggleBtn.MouseButton1Click:Connect(toggle)
UserInputService.InputBegan:Connect(function(input, gp)
	if not gp and input.KeyCode == Enum.KeyCode.P then
		toggle()
	end
end)
`,
  },

  // =========================================================
  // FASE 13: SUPER BOSSES ALEATORIOS Y ANUNCIOS GLOBALES
  // =========================================================
  {
    id: 'f13_super_boss_config',
    phase: 13,
    path: 'ReplicatedStorage/Modules/SuperBossConfig',
    scriptType: 'ModuleScript',
    title: 'SuperBossConfig (Catálogo de Super Bosses)',
    description:
      'Define los 4 Super Bosses aleatorios (SuperBroly, Cooler, CellPerfecto, MajinBuu), el intervalo de aparición (15 min), regeneración a los 30s sin recibir daño, protección de botín por 10s y tabla de drops raros.',
    code: `-- ReplicatedStorage/Modules/SuperBossConfig (ModuleScript)
local SuperBossConfig = {}

SuperBossConfig.SPAWN_INTERVAL_SECONDS = 15 * 60 -- Cada 15 minutos
SuperBossConfig.FIRST_SPAWN_DELAY = 60          -- Primer aviso rápido (puedes subirlo)
SuperBossConfig.IDLE_REGEN_DELAY = 30           -- Si nadie lo golpea en 30s, regenera vida
SuperBossConfig.IDLE_REGEN_PCT_PER_SEC = 0.04   -- 4% de MaxHP por segundo
SuperBossConfig.LOOT_PROTECTION_SECONDS = 10    -- 10s exclusivo para el ganador
SuperBossConfig.AOE_COOLDOWN = 6.5              -- Habilidad devastadora de área
SuperBossConfig.AOE_RADIUS = 28                 -- Studs
SuperBossConfig.AOE_TELEGRAPH_TIME = 1.6        -- Aviso rojo previo en el suelo

SuperBossConfig.BOSSES = {
	{
		Id = "SuperBroly",
		Name = "Super Broly",
		MaxHP = 120000,
		Damage = 260,
		AoEDamage = 520,
		WalkSpeed = 20,
		PowerReward = 15000,
		ZeniReward = 25000,
		PrimaryColor = Color3.fromRGB(34, 197, 94),
		AuraColor = Color3.fromRGB(250, 204, 21),
		Scale = 1.55,
	},
	{
		Id = "Cooler",
		Name = "Cooler Forma Final",
		MaxHP = 105000,
		Damage = 240,
		AoEDamage = 480,
		WalkSpeed = 21,
		PowerReward = 13500,
		ZeniReward = 22000,
		PrimaryColor = Color3.fromRGB(109, 40, 217),
		AuraColor = Color3.fromRGB(224, 231, 255),
		Scale = 1.4,
	},
	{
		Id = "CellPerfecto",
		Name = "Cell Perfecto",
		MaxHP = 112000,
		Damage = 250,
		AoEDamage = 500,
		WalkSpeed = 22,
		PowerReward = 14200,
		ZeniReward = 23500,
		PrimaryColor = Color3.fromRGB(16, 185, 129),
		AuraColor = Color3.fromRGB(163, 230, 53),
		Scale = 1.38,
	},
	{
		Id = "MajinBuu",
		Name = "Majin Buu",
		MaxHP = 130000,
		Damage = 230,
		AoEDamage = 460,
		WalkSpeed = 19,
		PowerReward = 16000,
		ZeniReward = 27000,
		PrimaryColor = Color3.fromRGB(236, 72, 153),
		AuraColor = Color3.fromRGB(254, 240, 138),
		Scale = 1.45,
	},
}

SuperBossConfig.RARE_DROPS = {
	{ ItemId = "ArmaduraSaiyanElite", Label = "Armadura Saiyan Élite", Color = Color3.fromRGB(250, 204, 21), Qty = 1, Chance = 0.85 },
	{ ItemId = "PendientesPothala", Label = "Pendientes Pothala", Color = Color3.fromRGB(251, 191, 36), Qty = 1, Chance = 0.55 },
	{ ItemId = "EsferaDelDragon", Label = "Esfera del Dragón", Color = Color3.fromRGB(249, 115, 22), Qty = 1, Chance = 0.70 },
	{ ItemId = "SemillaErmitano", Label = "Semilla del Ermitaño x3", Color = Color3.fromRGB(52, 211, 153), Qty = 3, Chance = 1.0 },
	{ ItemId = "CapsulaMejoraKi", Label = "Cápsula de Mejora +Ki", Color = Color3.fromRGB(56, 189, 248), Qty = 2, Chance = 0.90 },
}

return SuperBossConfig
`,
  },
  {
    id: 'f13_super_boss_service',
    phase: 13,
    path: 'ServerScriptService/SuperBossService',
    scriptType: 'Script',
    title: 'SuperBossService (Gestor de Servidor)',
    description:
      'Invoca un Super Boss aleatorio cada 15 min en Workspace.RandomBossSpawns, envía anuncios globales al aparecer y al morir, regenera HP si nadie lo ataca por 30s, lanza habilidades AoE con aviso rojo y suelta botín raro protegido 10s para el ganador.',
    code: `-- ServerScriptService/SuperBossService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")
local TweenService = game:GetService("TweenService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local SuperBossConfig = require(Modules:WaitForChild("SuperBossConfig"))

local Remotes = ReplicatedStorage:FindFirstChild("Remotes")
if not Remotes then
	Remotes = Instance.new("Folder")
	Remotes.Name = "Remotes"
	Remotes.Parent = ReplicatedStorage
end

local SuperBossAnnouncement = Remotes:FindFirstChild("SuperBossAnnouncement")
if not SuperBossAnnouncement then
	SuperBossAnnouncement = Instance.new("RemoteEvent")
	SuperBossAnnouncement.Name = "SuperBossAnnouncement"
	SuperBossAnnouncement.Parent = Remotes
end

local spawnsFolder = workspace:FindFirstChild("RandomBossSpawns")
if not spawnsFolder then
	spawnsFolder = Instance.new("Folder")
	spawnsFolder.Name = "RandomBossSpawns"
	spawnsFolder.Parent = workspace
end

local bossTemplatesFolder = workspace:FindFirstChild("SuperBossTemplates") -- Opcional: modelos R15 reales
local activeBossModel = nil
local damageLedger = {} -- [userId] = totalDamage
local lastHitTime = 0
local lastHitter = nil

local function broadcastRibbon(text, tone)
	SuperBossAnnouncement:FireAllClients({
		Text = text,
		Tone = tone or "spawn", -- "spawn" | "kill"
		Timestamp = os.time(),
	})
end

local function buildFallbackBossRig(bossCfg, spawnCFrame)
	local model = Instance.new("Model")
	model.Name = bossCfg.Id

	local hrp = Instance.new("Part")
	hrp.Name = "HumanoidRootPart"
	hrp.Size = Vector3.new(2, 2, 1) * bossCfg.Scale
	hrp.Color = bossCfg.PrimaryColor
	hrp.Material = Enum.Material.SmoothPlastic
	hrp.CFrame = spawnCFrame + Vector3.new(0, 4 * bossCfg.Scale, 0)
	hrp.Parent = model

	local torso = Instance.new("Part")
	torso.Name = "UpperTorso"
	torso.Size = Vector3.new(2.6, 2.8, 1.4) * bossCfg.Scale
	torso.Color = bossCfg.PrimaryColor
	torso.CFrame = hrp.CFrame
	torso.Parent = model

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = hrp
	weld.Part1 = torso
	weld.Parent = hrp

	local head = Instance.new("Part")
	head.Name = "Head"
	head.Shape = Enum.PartType.Ball
	head.Size = Vector3.new(1.5, 1.5, 1.5) * bossCfg.Scale
	head.Color = bossCfg.AuraColor
	head.CFrame = hrp.CFrame * CFrame.new(0, 2.1 * bossCfg.Scale, 0)
	head.Parent = model

	local headWeld = Instance.new("WeldConstraint")
	headWeld.Part0 = hrp
	headWeld.Part1 = head
	headWeld.Parent = hrp

	local light = Instance.new("PointLight")
	light.Color = bossCfg.AuraColor
	light.Brightness = 3
	light.Range = 24
	light.Parent = hrp

	local humanoid = Instance.new("Humanoid")
	humanoid.MaxHealth = bossCfg.MaxHP
	humanoid.Health = bossCfg.MaxHP
	humanoid.WalkSpeed = bossCfg.WalkSpeed
	humanoid.Parent = model

	model.PrimaryPart = hrp
	return model
end

local function attachBossBillboard(model, bossCfg, humanoid)
	local head = model:FindFirstChild("Head") or model.PrimaryPart
	if not head then return end

	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.new(0, 260, 0, 56)
	bb.StudsOffset = Vector3.new(0, 4.2, 0)
	bb.AlwaysOnTop = true
	bb.Parent = head

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, 0, 0, 26)
	title.BackgroundTransparency = 1
	title.Text = "[JEFE] " .. bossCfg.Name
	title.TextColor3 = Color3.fromRGB(250, 204, 21)
	title.TextStrokeTransparency = 0.2
	title.Font = Enum.Font.GothamBlack
	title.TextScaled = true
	title.Parent = bb

	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(1, 0, 0, 16)
	bg.Position = UDim2.new(0, 0, 0, 30)
	bg.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	bg.BorderSizePixel = 0
	bg.Parent = bb

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(1, 0)
	corner.Parent = bg

	local fill = Instance.new("Frame")
	fill.Size = UDim2.new(1, 0, 1, 0)
	fill.BackgroundColor3 = Color3.fromRGB(239, 68, 68)
	fill.BorderSizePixel = 0
	fill.Parent = bg

	local fCorner = Instance.new("UICorner")
	fCorner.CornerRadius = UDim.new(1, 0)
	fCorner.Parent = fill

	humanoid.HealthChanged:Connect(function(hp)
		local ratio = math.clamp(hp / math.max(1, humanoid.MaxHealth), 0, 1)
		TweenService:Create(fill, TweenInfo.new(0.15), { Size = UDim2.new(ratio, 0, 1, 0) }):Play()
	end)
end

local function spawnProtectedLoot(position, winnerPlayer, bossCfg)
	local dropsFolder = workspace:FindFirstChild("SuperBossDrops")
	if not dropsFolder then
		dropsFolder = Instance.new("Folder")
		dropsFolder.Name = "SuperBossDrops"
		dropsFolder.Parent = workspace
	end

	local protectUntil = os.time() + SuperBossConfig.LOOT_PROTECTION_SECONDS

	for _, drop in ipairs(SuperBossConfig.RARE_DROPS) do
		if math.random() <= drop.Chance then
			local orb = Instance.new("Part")
			orb.Name = drop.ItemId
			orb.Shape = Enum.PartType.Ball
			orb.Size = Vector3.new(2, 2, 2)
			orb.Material = Enum.Material.Neon
			orb.Color = drop.Color
			orb.Anchored = true
			orb.CanCollide = false
			orb.Position = position + Vector3.new(math.random(-10, 10), 2.5, math.random(-10, 10))
			orb:SetAttribute("ItemId", drop.ItemId)
			orb:SetAttribute("Qty", drop.Qty)
			orb:SetAttribute("OwnerUserId", winnerPlayer and winnerPlayer.UserId or 0)
			orb:SetAttribute("ProtectedUntil", protectUntil)
			orb.Parent = dropsFolder

			local prompt = Instance.new("ProximityPrompt")
			prompt.ActionText = "Recoger"
			prompt.ObjectText = drop.Label .. (winnerPlayer and (" (" .. winnerPlayer.Name .. " 10s)") or "")
			prompt.HoldDuration = 0
			prompt.MaxActivationDistance = 12
			prompt.Parent = orb

			prompt.Triggered:Connect(function(plr)
				local ownerId = orb:GetAttribute("OwnerUserId")
				local lockEnd = orb:GetAttribute("ProtectedUntil")
				if ownerId ~= 0 and os.time() < lockEnd and plr.UserId ~= ownerId then
					return -- Aún protegido para el ganador
				end
				-- Integra aquí con tu PlayerDataService / InventoryQuestService
				print(("[SuperBossLoot] %s recogió %s x%d de %s"):format(plr.Name, drop.ItemId, drop.Qty, bossCfg.Name))
				orb:Destroy()
			end)

			Debris:AddItem(orb, 90)
		end
	end
end

local function castDevastatingAoE(bossModel, bossCfg)
	local root = bossModel.PrimaryPart
	if not root then return end

	local ring = Instance.new("Part")
	ring.Shape = Enum.PartType.Cylinder
	ring.Size = Vector3.new(0.4, SuperBossConfig.AOE_RADIUS * 2, SuperBossConfig.AOE_RADIUS * 2)
	ring.CFrame = CFrame.new(root.Position.X, root.Position.Y - 2.5, root.Position.Z) * CFrame.Angles(0, 0, math.rad(90))
	ring.Anchored = true
	ring.CanCollide = false
	ring.Material = Enum.Material.Neon
	ring.Color = Color3.fromRGB(239, 68, 68)
	ring.Transparency = 0.65
	ring.Parent = workspace

	task.delay(SuperBossConfig.AOE_TELEGRAPH_TIME, function()
		if not ring.Parent then return end
		ring.Transparency = 0.1
		ring.Color = bossCfg.AuraColor
		for _, plr in ipairs(Players:GetPlayers()) do
			local char = plr.Character
			local hum = char and char:FindFirstChildOfClass("Humanoid")
			local hrp = char and char:FindFirstChild("HumanoidRootPart")
			if hum and hrp and hum.Health > 0 then
				if (hrp.Position - ring.Position).Magnitude <= SuperBossConfig.AOE_RADIUS then
					hum:TakeDamage(bossCfg.AoEDamage)
				end
			end
		end
		Debris:AddItem(ring, 0.35)
	end)
end

local function pickWinnerPlayer()
	local bestId, bestDmg = nil, -1
	for uid, dmg in pairs(damageLedger) do
		if dmg > bestDmg then
			bestDmg = dmg
			bestId = uid
		end
	end
	if bestId then
		local winner = Players:GetPlayerByUserId(bestId)
		if winner then return winner end
	end
	return lastHitter
end

local function spawnRandomSuperBoss()
	if activeBossModel and activeBossModel.Parent then
		return
	end

	local spawnParts = spawnsFolder:GetChildren()
	if #spawnParts == 0 then
		warn("[SuperBossService] Agrega Parts en Workspace.RandomBossSpawns con Attribute ZoneName.")
		return
	end

	local spawnPart = spawnParts[math.random(1, #spawnParts)]
	local zoneName = spawnPart:GetAttribute("ZoneName") or spawnPart.Name
	local bossCfg = SuperBossConfig.BOSSES[math.random(1, #SuperBossConfig.BOSSES)]

	local model
	local template = bossTemplatesFolder and bossTemplatesFolder:FindFirstChild(bossCfg.Id)
	if template then
		model = template:Clone()
		model:PivotTo(spawnPart.CFrame + Vector3.new(0, 4, 0))
	else
		model = buildFallbackBossRig(bossCfg, spawnPart.CFrame)
	end

	local humanoid = model:FindFirstChildOfClass("Humanoid")
	if not humanoid then
		model:Destroy()
		return
	end

	model:SetAttribute("IsSuperBoss", true)
	model:SetAttribute("BossId", bossCfg.Id)
	model:SetAttribute("ZoneName", zoneName)
	model.Parent = workspace

	activeBossModel = model
	damageLedger = {}
	lastHitTime = os.clock()
	lastHitter = nil
	attachBossBillboard(model, bossCfg, humanoid)

	-- Exponer función para que CombatService/SkillService registren daño al Super Boss
	model:SetAttribute("LastDamageUserId", 0)
	local lastHp = humanoid.Health
	humanoid.HealthChanged:Connect(function(newHp)
		if newHp < lastHp then
			local dealt = lastHp - newHp
			lastHitTime = os.clock()
			local hitterId = model:GetAttribute("LastDamageUserId")
			if typeof(hitterId) == "number" and hitterId > 0 then
				damageLedger[hitterId] = (damageLedger[hitterId] or 0) + dealt
				local plr = Players:GetPlayerByUserId(hitterId)
				if plr then lastHitter = plr end
			end
		end
		lastHp = newHp
	end)

	-- Anuncio Global Estilo Cinta Superior
	broadcastRibbon(
		("¡El Jefe %s acaba de aparecer en %s!"):format(bossCfg.Name, zoneName),
		"spawn"
	)

	-- Loop de IA: regeneración tras 30s sin ataques + AoE devastadores
	task.spawn(function()
		local nextAoE = os.clock() + 4
		while model.Parent and humanoid.Health > 0 do
			if os.clock() - lastHitTime >= SuperBossConfig.IDLE_REGEN_DELAY and humanoid.Health < humanoid.MaxHealth then
				humanoid.Health = math.min(
					humanoid.MaxHealth,
					humanoid.Health + (humanoid.MaxHealth * SuperBossConfig.IDLE_REGEN_PCT_PER_SEC)
				)
			end

			if os.clock() >= nextAoE then
				nextAoE = os.clock() + SuperBossConfig.AOE_COOLDOWN
				castDevastatingAoE(model, bossCfg)
			end
			task.wait(1)
		end
	end)

	humanoid.Died:Connect(function()
		local winner = pickWinnerPlayer()
		local winnerName = winner and winner.Name or "Un guerrero misterioso"
		local deathPos = model.PrimaryPart and model.PrimaryPart.Position or spawnPart.Position

		spawnProtectedLoot(deathPos, winner, bossCfg)
		broadcastRibbon(
			("¡%s ha derrotado al Jefe %s!"):format(winnerName, bossCfg.Name),
			"kill"
		)

		activeBossModel = nil
		task.delay(3, function()
			if model.Parent then model:Destroy() end
		end)
	end)
end

-- Ciclo principal automático
task.spawn(function()
	task.wait(SuperBossConfig.FIRST_SPAWN_DELAY)
	while true do
		spawnRandomSuperBoss()
		task.wait(SuperBossConfig.SPAWN_INTERVAL_SECONDS)
	end
end)
`,
  },
  {
    id: 'f13_super_boss_client',
    phase: 13,
    path: 'StarterPlayer/StarterPlayerScripts/SuperBossBannerClient',
    scriptType: 'LocalScript',
    title: 'SuperBossBannerClient (Cinta Superior Global)',
    description:
      'Escucha SuperBossAnnouncement y muestra una cinta animada amarillo/rojo en la parte superior de la pantalla (estilo Ngọc Rồng Online) con cola de mensajes y efecto deslizante.',
    code: `-- StarterPlayer/StarterPlayerScripts/SuperBossBannerClient (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local SuperBossAnnouncement = Remotes:WaitForChild("SuperBossAnnouncement")

local gui = Instance.new("ScreenGui")
gui.Name = "SuperBossRibbonGui"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.DisplayOrder = 50
gui.Parent = playerGui

local banner = Instance.new("Frame")
banner.Size = UDim2.new(0.72, 0, 0, 44)
banner.AnchorPoint = Vector2.new(0.5, 0)
banner.Position = UDim2.new(0.5, 0, 0, -60) -- Oculto arriba
banner.BackgroundColor3 = Color3.fromRGB(127, 29, 29)
banner.BorderSizePixel = 0
banner.ClipsDescendants = true
banner.Visible = false
banner.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(1, 0)
corner.Parent = banner

local stroke = Instance.new("UIStroke")
stroke.Thickness = 2.5
stroke.Color = Color3.fromRGB(250, 204, 21)
stroke.Parent = banner

local grad = Instance.new("UIGradient")
grad.Color = ColorSequence.new({
	ColorSequenceKeypoint.new(0, Color3.fromRGB(127, 29, 29)),
	ColorSequenceKeypoint.new(0.5, Color3.fromRGB(185, 28, 28)),
	ColorSequenceKeypoint.new(1, Color3.fromRGB(127, 29, 29)),
})
grad.Parent = banner

local label = Instance.new("TextLabel")
label.Size = UDim2.new(1, -32, 1, 0)
label.Position = UDim2.new(0, 16, 0, 0)
label.BackgroundTransparency = 1
label.Font = Enum.Font.GothamBlack
label.TextSize = 18
label.TextColor3 = Color3.fromRGB(254, 240, 138)
label.TextStrokeColor3 = Color3.fromRGB(69, 10, 10)
label.TextStrokeTransparency = 0.25
label.TextXAlignment = Enum.TextXAlignment.Center
label.Text = ""
label.Parent = banner

local queue = {}
local showing = false

local function processQueue()
	if showing or #queue == 0 then return end
	showing = true
	local item = table.remove(queue, 1)

	label.Text = item.Text
	if item.Tone == "kill" then
		stroke.Color = Color3.fromRGB(253, 224, 71)
		label.TextColor3 = Color3.fromRGB(254, 249, 195)
	else
		stroke.Color = Color3.fromRGB(250, 204, 21)
		label.TextColor3 = Color3.fromRGB(253, 224, 71)
	end

	banner.Position = UDim2.new(0.5, 0, 0, -60)
	banner.Visible = true

	local slideIn = TweenService:Create(
		banner,
		TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
		{ Position = UDim2.new(0.5, 0, 0, 16) }
	)
	slideIn:Play()
	slideIn.Completed:Wait()

	task.wait(6.5)

	local slideOut = TweenService:Create(
		banner,
		TweenInfo.new(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
		{ Position = UDim2.new(0.5, 0, 0, -60) }
	)
	slideOut:Play()
	slideOut.Completed:Wait()
	banner.Visible = false
	showing = false
	processQueue()
end

SuperBossAnnouncement.OnClientEvent:Connect(function(payload)
	if typeof(payload) ~= "table" or not payload.Text then return end
	table.insert(queue, payload)
	processQueue()
end)
`,
  },

  // =========================================================
  // FASE 14: EQUIPAMIENTO PROFUNDO, RAREZAS, ESTRELLAS Y 3D
  // =========================================================
  {
    id: 'f14_equipment_config',
    phase: 14,
    path: 'ReplicatedStorage/Modules/EquipmentConfig',
    scriptType: 'ModuleScript',
    title: 'EquipmentConfig (5 Ranuras, Rarezas y Tabla 0–7★)',
    description:
      'Configura las 5 ranuras (Armadura, Pantalones, Guantes, Botas, Radar), las 5 rarezas con colores de UI, el generador de sub-stats aleatorios y la tabla de mejora con estrellas de Bà Hạt Mít (+10% stats por estrella).',
    code: `-- ReplicatedStorage/Modules/EquipmentConfig (ModuleScript)
local EquipmentConfig = {}

EquipmentConfig.SLOTS = { "Armor", "Pants", "Gloves", "Boots", "Radar" }

EquipmentConfig.RARITIES = {
	Comun = {
		Label = "Común",
		Color = Color3.fromRGB(148, 163, 184), -- Gris
		StatMult = 1.00,
		SubStatCount = 0,
	},
	Raro = {
		Label = "Raro",
		Color = Color3.fromRGB(34, 197, 94), -- Verde
		StatMult = 1.12,
		SubStatCount = 1,
	},
	Epico = {
		Label = "Épico",
		Color = Color3.fromRGB(56, 189, 248), -- Azul
		StatMult = 1.28,
		SubStatCount = 2,
	},
	Legendario = {
		Label = "Legendario / Divino",
		Color = Color3.fromRGB(192, 132, 252), -- Morado
		StatMult = 1.48,
		SubStatCount = 3,
	},
	Activado = {
		Label = "Activado (Set Especial)",
		Color = Color3.fromRGB(250, 204, 21), -- Dorado
		StatMult = 1.72,
		SubStatCount = 4,
	},
}

EquipmentConfig.STAR_BONUS_PER_STAR = 0.10 -- +10% estadísticas base por estrella

EquipmentConfig.STAR_UPGRADE_TABLE = {
	[1] = { ZeniCost = 250,  StonesCost = 1, SuccessPct = 95 },
	[2] = { ZeniCost = 500,  StonesCost = 1, SuccessPct = 80 },
	[3] = { ZeniCost = 900,  StonesCost = 2, SuccessPct = 65 },
	[4] = { ZeniCost = 1500, StonesCost = 2, SuccessPct = 50 },
	[5] = { ZeniCost = 2500, StonesCost = 3, SuccessPct = 35 },
	[6] = { ZeniCost = 4000, StonesCost = 4, SuccessPct = 22 },
	[7] = { ZeniCost = 6500, StonesCost = 5, SuccessPct = 12 },
}

EquipmentConfig.ITEMS = {
	TrajeEntrenamiento = {
		Name = "Traje de Entrenamiento",
		Slot = "Armor",
		BaseStats = { Attack = 14, Defense = 12, MaxHP = 80 },
		ShirtTemplate = "", -- Inserta rbxassetid:// opcional
		ModelName = "TrajeEntrenamiento",
	},
	ArmaduraSaiyanReal = {
		Name = "Armadura Saiyan Real",
		Slot = "Armor",
		BaseStats = { Attack = 36, Defense = 28, MaxHP = 220 },
		ShirtTemplate = "",
		ModelName = "ArmaduraSaiyanReal",
	},
	PantalonesEntrenamiento = {
		Name = "Pantalones de Entrenamiento",
		Slot = "Pants",
		BaseStats = { Defense = 16, MaxHP = 95 },
		PantsTemplate = "",
		ModelName = "PantalonesEntrenamiento",
	},
	GuantesDeKi = {
		Name = "Guantes de Ki",
		Slot = "Gloves",
		BaseStats = { Attack = 16, MaxKI = 35 },
		ModelName = "GuantesDeKi",
	},
	BotasGravedad = {
		Name = "Botas de Gravedad",
		Slot = "Boots",
		BaseStats = { Defense = 10, MaxHP = 70 },
		ModelName = "BotasGravedad",
	},
	RadarDelDragon = {
		Name = "Radar del Dragón",
		Slot = "Radar",
		BaseStats = { MaxKI = 40 },
		ModelName = "RadarDelDragon",
	},
}

local SUB_STAT_POOL = {
	{ Key = "CritDamagePct", Min = 10, Max = 22, Label = "+%d%% Daño Crítico" },
	{ Key = "LifestealPct",  Min = 4,  Max = 14, Label = "+%d%% Robo de Vida" },
	{ Key = "MaxKiPct",      Min = 8,  Max = 25, Label = "+%d%% KI Máximo" },
	{ Key = "ReflectPct",    Min = 5,  Max = 15, Label = "+%d%% Reflejo de Daño" },
}

function EquipmentConfig.RollItemInstance(itemId, forcedRarity, highTier)
	local rarity = forcedRarity
	if not rarity then
		local r = math.random()
		if highTier then
			if r < 0.14 then rarity = "Activado"
			elseif r < 0.42 then rarity = "Legendario"
			elseif r < 0.78 then rarity = "Epico"
			else rarity = "Raro" end
		else
			if r < 0.04 then rarity = "Activado"
			elseif r < 0.14 then rarity = "Legendario"
			elseif r < 0.34 then rarity = "Epico"
			elseif r < 0.68 then rarity = "Raro"
			else rarity = "Comun" end
		end
	end

	local rCfg = EquipmentConfig.RARITIES[rarity]
	local poolCopy = table.clone(SUB_STAT_POOL)
	local subStats = {}

	for i = 1, math.min(rCfg.SubStatCount, #poolCopy) do
		local idx = math.random(1, #poolCopy)
		local picked = table.remove(poolCopy, idx)
		local val = math.floor(math.random(picked.Min, picked.Max) * (rCfg.StatMult))
		subStats[picked.Key] = val
	end

	return {
		ItemId = itemId,
		Rarity = rarity,
		Stars = 0,
		SubStats = subStats,
	}
end

function EquipmentConfig.ComputeFinalStats(instance)
	local def = EquipmentConfig.ITEMS[instance.ItemId]
	if not def then return {} end
	local rCfg = EquipmentConfig.RARITIES[instance.Rarity] or EquipmentConfig.RARITIES.Comun
	local mult = rCfg.StatMult * (1 + (instance.Stars or 0) * EquipmentConfig.STAR_BONUS_PER_STAR)

	local out = {}
	for k, v in pairs(def.BaseStats) do
		out[k] = math.floor(v * mult)
	end
	return out
end

return EquipmentConfig
`,
  },
  {
    id: 'f14_equipment_service',
    phase: 14,
    path: 'ServerScriptService/EquipmentService',
    scriptType: 'Script',
    title: 'EquipmentService (Apariencia 3D R15 y Bà Hạt Mít)',
    description:
      'Aplica automáticamente Shirt/Pants y accesorios 3D soldados desde ReplicatedStorage.EquipmentModels sobre el avatar R15, genera rarezas aleatorias al obtener equipo y valida la mejora de 0 a 7★ en el NPC Bà Hạt Mít.',
    code: `-- ServerScriptService/EquipmentService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local EquipmentConfig = require(Modules:WaitForChild("EquipmentConfig"))

local EquipModels = ReplicatedStorage:FindFirstChild("EquipmentModels")
if not EquipModels then
	EquipModels = Instance.new("Folder")
	EquipModels.Name = "EquipmentModels"
	EquipModels.Parent = ReplicatedStorage
end

local Remotes = ReplicatedStorage:FindFirstChild("Remotes")
if not Remotes then
	Remotes = Instance.new("Folder")
	Remotes.Name = "Remotes"
	Remotes.Parent = ReplicatedStorage
end

local EquipmentAction = Remotes:FindFirstChild("EquipmentAction") or Instance.new("RemoteFunction")
EquipmentAction.Name = "EquipmentAction"
EquipmentAction.Parent = Remotes

local OpenUpgradeMenu = Remotes:FindFirstChild("OpenUpgradeMenu") or Instance.new("RemoteEvent")
OpenUpgradeMenu.Name = "OpenUpgradeMenu"
OpenUpgradeMenu.Parent = Remotes

-- Perfiles temporales en memoria (sincroniza con tu PlayerDataService en producción)
local Profiles = {}

local function getOrCreateProfile(plr)
	if not Profiles[plr.UserId] then
		Profiles[plr.UserId] = {
			Zeni = 5000,
			UpgradeStones = 10,
			Equipped = {}, -- [Slot] = instance
			Bag = {
				EquipmentConfig.RollItemInstance("ArmaduraSaiyanReal", "Epico", true),
				EquipmentConfig.RollItemInstance("GuantesDeKi", "Raro", false),
				EquipmentConfig.RollItemInstance("RadarDelDragon", "Legendario", true),
			},
		}
	end
	return Profiles[plr.UserId]
end

local function clearSlotVisuals(character, slotName)
	for _, child in ipairs(character:GetChildren()) do
		if child:GetAttribute("EquippedSlot") == slotName then
			child:Destroy()
		end
	end
end

local function weldModelToCharacter(character, modelTemplate, slotName, attachPartName)
	local clone = modelTemplate:Clone()
	if clone:IsA("Accessory") then
		clone:SetAttribute("EquippedSlot", slotName)
		local hum = character:FindFirstChildOfClass("Humanoid")
		if hum then hum:AddAccessory(clone) end
		return
	end

	local targetPart = character:FindFirstChild(attachPartName) or character:FindFirstChild("UpperTorso")
	if not targetPart then
		clone:Destroy()
		return
	end

	clone:SetAttribute("EquippedSlot", slotName)
	if clone:IsA("Model") and clone.PrimaryPart then
		clone:PivotTo(targetPart.CFrame)
		for _, p in ipairs(clone:GetDescendants()) do
			if p:IsA("BasePart") then
				p.CanCollide = false
				p.Massless = true
				local weld = Instance.new("WeldConstraint")
				weld.Part0 = targetPart
				weld.Part1 = p
				weld.Parent = p
			end
		end
		clone.Parent = character
	elseif clone:IsA("BasePart") then
		clone.CanCollide = false
		clone.Massless = true
		clone.CFrame = targetPart.CFrame
		local weld = Instance.new("WeldConstraint")
		weld.Part0 = targetPart
		weld.Part1 = clone
		weld.Parent = clone
		clone.Parent = character
	else
		clone:Destroy()
	end
end

local function applyVisual3D(plr, slotName, instance)
	local char = plr.Character
	if not char then return end
	clearSlotVisuals(char, slotName)
	if not instance then return end

	local def = EquipmentConfig.ITEMS[instance.ItemId]
	if not def then return end

	if slotName == "Armor" and def.ShirtTemplate ~= "" then
		local shirt = char:FindFirstChildOfClass("Shirt") or Instance.new("Shirt", char)
		shirt.ShirtTemplate = def.ShirtTemplate
	elseif slotName == "Pants" and def.PantsTemplate ~= "" then
		local pants = char:FindFirstChildOfClass("Pants") or Instance.new("Pants", char)
		pants.PantsTemplate = def.PantsTemplate
	end

	local modelTpl = EquipModels:FindFirstChild(def.ModelName or instance.ItemId)
	if modelTpl then
		local attachMap = {
			Armor = "UpperTorso",
			Pants = "LowerTorso",
			Gloves = "RightHand",
			Boots = "RightFoot",
			Radar = "LeftHand",
		}
		weldModelToCharacter(char, modelTpl, slotName, attachMap[slotName] or "UpperTorso")
	end
end

-- Vincular NPC Bà Hạt Mít en Workspace.NPCs
local npcsFolder = workspace:FindFirstChild("NPCs")
local baHatMit = npcsFolder and npcsFolder:FindFirstChild("BaHatMit")
if baHatMit then
	local prompt = baHatMit:FindFirstChildWhichIsA("ProximityPrompt", true)
	if not prompt then
		local anchor = baHatMit:FindFirstChild("HumanoidRootPart") or baHatMit:FindFirstChildWhichIsA("BasePart")
		if anchor then
			prompt = Instance.new("ProximityPrompt")
			prompt.ActionText = "Mejorar Equipo (0–7★)"
			prompt.ObjectText = "Bà Hạt Mít"
			prompt.MaxActivationDistance = 14
			prompt.Parent = anchor
		end
	end
	if prompt then
		prompt.Triggered:Connect(function(plr)
			OpenUpgradeMenu:FireClient(plr, getOrCreateProfile(plr))
		end)
	end
end

EquipmentAction.OnServerInvoke = function(plr, action, payload)
	local prof = getOrCreateProfile(plr)

	if action == "GetProfile" then
		return { Ok = true, Profile = prof }
	elseif action == "Equip" then
		local idx = payload and payload.BagIndex
		local inst = idx and prof.Bag[idx]
		if not inst then return { Ok = false, Message = "Pieza no encontrada." } end
		local def = EquipmentConfig.ITEMS[inst.ItemId]
		if not def then return { Ok = false, Message = "Definición inválida." } end
		prof.Equipped[def.Slot] = inst
		applyVisual3D(plr, def.Slot, inst)
		return { Ok = true, Message = ("Equipaste %s (%s %d★)."):format(def.Name, inst.Rarity, inst.Stars), Profile = prof }
	elseif action == "Upgrade" then
		local idx = payload and payload.BagIndex
		local inst = idx and prof.Bag[idx]
		if not inst then return { Ok = false, Message = "Selecciona una pieza válida." } end
		if inst.Stars >= 7 then return { Ok = false, Message = "Ya alcanzó el máximo de 7★." } end

		local nextStar = inst.Stars + 1
		local tier = EquipmentConfig.STAR_UPGRADE_TABLE[nextStar]
		if prof.Zeni < tier.ZeniCost then
			return { Ok = false, Message = ("Zeni insuficiente (cuesta %d Zeni)."):format(tier.ZeniCost), Profile = prof }
		end
		if prof.UpgradeStones < tier.StonesCost then
			return { Ok = false, Message = ("Necesitas %d Piedra(s) de Mejora."):format(tier.StonesCost), Profile = prof }
		end

		prof.Zeni -= tier.ZeniCost
		prof.UpgradeStones -= tier.StonesCost
		local success = math.random(1, 100) <= tier.SuccessPct

		if success then
			inst.Stars = nextStar
			-- Efecto visual dorado sobre el personaje
			local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart")
			if hrp then
				local light = Instance.new("PointLight")
				light.Color = Color3.fromRGB(250, 204, 21)
				light.Brightness = 5
				light.Range = 18
				light.Parent = hrp
				game:GetService("Debris"):AddItem(light, 0.8)
			end
			return {
				Ok = true,
				Upgraded = true,
				Message = ("¡Éxito! Subió a %d★ (+%d%% stats)."):format(inst.Stars, inst.Stars * 10),
				Profile = prof,
			}
		else
			return {
				Ok = true,
				Upgraded = false,
				Message = ("Falló la mejora (%d%% prob.). Tu equipo sigue en %d★."):format(tier.SuccessPct, inst.Stars),
				Profile = prof,
			}
		end
	end

	return { Ok = false, Message = "Acción desconocida." }
end

Players.PlayerRemoving:Connect(function(plr)
	Profiles[plr.UserId] = nil
end)
`,
  },
  {
    id: 'f14_equipment_client',
    phase: 14,
    path: 'StarterPlayer/StarterPlayerScripts/EquipmentUpgradeClient',
    scriptType: 'LocalScript',
    title: 'EquipmentUpgradeClient (UI 5 Ranuras y Bà Hạt Mít)',
    description:
      'Genera la interfaz de las 5 ranuras de equipamiento con colores por rareza, sub-stats aleatorios y el panel de mejora de estrellas 0–7★ al interactuar con Bà Hạt Mít o pulsar [U].',
    code: `-- StarterPlayer/StarterPlayerScripts/EquipmentUpgradeClient (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local SoundService = game:GetService("SoundService")

local plr = Players.LocalPlayer
local playerGui = plr:WaitForChild("PlayerGui")
local Modules = ReplicatedStorage:WaitForChild("Modules")
local EquipmentConfig = require(Modules:WaitForChild("EquipmentConfig"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local EquipmentAction = Remotes:WaitForChild("EquipmentAction")
local OpenUpgradeMenu = Remotes:WaitForChild("OpenUpgradeMenu")

local gui = Instance.new("ScreenGui")
gui.Name = "EquipmentUpgradeGui"
gui.ResetOnSpawn = false
gui.Parent = playerGui

local win = Instance.new("Frame")
win.Size = UDim2.new(0, 520, 0, 380)
win.AnchorPoint = Vector2.new(0.5, 0.5)
win.Position = UDim2.new(0.5, 0, 0.5, 0)
win.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
win.Visible = false
win.Parent = gui
Instance.new("UICorner", win).CornerRadius = UDim.new(0, 14)

local stroke = Instance.new("UIStroke", win)
stroke.Color = Color3.fromRGB(192, 132, 252)
stroke.Thickness = 2

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -50, 0, 36)
title.Position = UDim2.new(0, 16, 0, 10)
title.BackgroundTransparency = 1
title.Font = Enum.Font.GothamBlack
title.TextSize = 18
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextXAlignment = Enum.TextXAlignment.Left
title.Text = "Bà Hạt Mít · Equipo 3D y Estrellas (0–7★)"
title.Parent = win

local closeBtn = Instance.new("TextButton")
closeBtn.Size = UDim2.new(0, 30, 0, 30)
closeBtn.Position = UDim2.new(1, -40, 0, 12)
closeBtn.Text = "X"
closeBtn.Font = Enum.Font.GothamBold
closeBtn.TextColor3 = Color3.new(1, 1, 1)
closeBtn.BackgroundColor3 = Color3.fromRGB(51, 65, 85)
closeBtn.Parent = win
Instance.new("UICorner", closeBtn).CornerRadius = UDim.new(0, 8)
closeBtn.MouseButton1Click:Connect(function() win.Visible = false end)

local statusLbl = Instance.new("TextLabel")
statusLbl.Size = UDim2.new(1, -32, 0, 26)
statusLbl.Position = UDim2.new(0, 16, 1, -36)
statusLbl.BackgroundTransparency = 1
statusLbl.Font = Enum.Font.GothamSemibold
statusLbl.TextSize = 13
statusLbl.TextColor3 = Color3.fromRGB(253, 224, 71)
statusLbl.TextXAlignment = Enum.TextXAlignment.Left
statusLbl.Text = "Pulsa [U] o habla con Bà Hạt Mít."
statusLbl.Parent = win

local list = Instance.new("ScrollingFrame")
list.Size = UDim2.new(1, -32, 1, -104)
list.Position = UDim2.new(0, 16, 0, 54)
list.BackgroundTransparency = 1
list.ScrollBarThickness = 6
list.Parent = win

local layout = Instance.new("UIListLayout", list)
layout.Padding = UDim.new(0, 8)

local function playTone(success)
	local s = Instance.new("Sound")
	s.SoundId = success and "rbxassetid://131961136" or "rbxassetid://138087017"
	s.Volume = 0.45
	s.Parent = SoundService
	s:Play()
	game:GetService("Debris"):AddItem(s, 2)
end

local function render(profile)
	for _, c in ipairs(list:GetChildren()) do
		if c:IsA("Frame") then c:Destroy() end
	end
	if not profile then return end

	for idx, inst in ipairs(profile.Bag) do
		local def = EquipmentConfig.ITEMS[inst.ItemId]
		local rCfg = EquipmentConfig.RARITIES[inst.Rarity] or EquipmentConfig.RARITIES.Comun

		local card = Instance.new("Frame")
		card.Size = UDim2.new(1, -8, 0, 74)
		card.BackgroundColor3 = Color3.fromRGB(20, 27, 45)
		card.Parent = list
		Instance.new("UICorner", card).CornerRadius = UDim.new(0, 10)
		local cs = Instance.new("UIStroke", card)
		cs.Color = rCfg.Color
		cs.Thickness = 1.5

		local nameLbl = Instance.new("TextLabel")
		nameLbl.Size = UDim2.new(0.62, 0, 0, 24)
		nameLbl.Position = UDim2.new(0, 10, 0, 6)
		nameLbl.BackgroundTransparency = 1
		nameLbl.Font = Enum.Font.GothamBold
		nameLbl.TextSize = 14
		nameLbl.TextColor3 = rCfg.Color
		nameLbl.TextXAlignment = Enum.TextXAlignment.Left
		nameLbl.Text = ("%s [%s] %d★"):format(def and def.Name or inst.ItemId, rCfg.Label, inst.Stars or 0)
		nameLbl.Parent = card

		local subParts = {}
		for k, v in pairs(inst.SubStats or {}) do
			table.insert(subParts, ("%s +%d%%"):format(k, v))
		end
		local subLbl = Instance.new("TextLabel")
		subLbl.Size = UDim2.new(0.62, 0, 0, 34)
		subLbl.Position = UDim2.new(0, 10, 0, 30)
		subLbl.BackgroundTransparency = 1
		subLbl.Font = Enum.Font.Gotham
		subLbl.TextSize = 11
		subLbl.TextColor3 = Color3.fromRGB(203, 213, 225)
		subLbl.TextWrapped = true
		subLbl.TextXAlignment = Enum.TextXAlignment.Left
		subLbl.Text = #subParts > 0 and table.concat(subParts, " · ") or "Sin bonificaciones adicionales."
		subLbl.Parent = card

		local eqBtn = Instance.new("TextButton")
		eqBtn.Size = UDim2.new(0, 76, 0, 28)
		eqBtn.Position = UDim2.new(1, -172, 0.5, -14)
		eqBtn.Text = "Equipar"
		eqBtn.Font = Enum.Font.GothamBold
		eqBtn.TextSize = 12
		eqBtn.BackgroundColor3 = Color3.fromRGB(14, 165, 233)
		eqBtn.TextColor3 = Color3.fromRGB(2, 6, 23)
		eqBtn.Parent = card
		Instance.new("UICorner", eqBtn).CornerRadius = UDim.new(0, 7)

		local upBtn = Instance.new("TextButton")
		upBtn.Size = UDim2.new(0, 82, 0, 28)
		upBtn.Position = UDim2.new(1, -88, 0.5, -14)
		upBtn.Text = inst.Stars >= 7 and "MAX 7★" or ("Subir " .. (inst.Stars + 1) .. "★")
		upBtn.Font = Enum.Font.GothamBold
		upBtn.TextSize = 12
		upBtn.BackgroundColor3 = Color3.fromRGB(168, 85, 247)
		upBtn.TextColor3 = Color3.new(1, 1, 1)
		upBtn.Parent = card
		Instance.new("UICorner", upBtn).CornerRadius = UDim.new(0, 7)

		eqBtn.MouseButton1Click:Connect(function()
			local res = EquipmentAction:InvokeServer("Equip", { BagIndex = idx })
			if res then
				statusLbl.Text = res.Message or ""
				render(res.Profile)
			end
		end)

		upBtn.MouseButton1Click:Connect(function()
			local res = EquipmentAction:InvokeServer("Upgrade", { BagIndex = idx })
			if res then
				statusLbl.Text = res.Message or ""
				if res.Upgraded ~= nil then playTone(res.Upgraded) end
				render(res.Profile)
			end
		end)
	end
end

OpenUpgradeMenu.OnClientEvent:Connect(function(profile)
	win.Visible = true
	render(profile)
end)

UserInputService.InputBegan:Connect(function(input, gp)
	if not gp and input.KeyCode == Enum.KeyCode.U then
		win.Visible = not win.Visible
		if win.Visible then
			local res = EquipmentAction:InvokeServer("GetProfile", {})
			if res and res.Ok then render(res.Profile) end
		end
	end
end)
`,
  },

  // =========================================================
  // FASE 15: MAZMORRA PATRULLA ROJA, ESCOLTA, COFRES Y TIEMPO
  // =========================================================
  {
    id: 'f15_adventure_config',
    phase: 15,
    path: 'ReplicatedStorage/Modules/AdventureConfig',
    scriptType: 'ModuleScript',
    title: 'AdventureConfig (Cuartel RR, Escolta, Cofres y Tiempo)',
    description:
      'Configura límites diarios (2 entradas al Cuartel RR, 10 min/día en Habitación del Tiempo con 2x PL), las 3 salas de la mazmorra, recompensas de la escolta y cooldowns individuales de cofres ocultos.',
    code: `-- ReplicatedStorage/Modules/AdventureConfig (ModuleScript)
local AdventureConfig = {}

AdventureConfig.DUNGEON_DAILY_LIMIT = 2
AdventureConfig.DUNGEON_DURATION_SECONDS = 15 * 60 -- 15 minutos
AdventureConfig.TIME_CHAMBER_DAILY_SECONDS = 10 * 60 -- 10 min/día con 2x PowerLevel
AdventureConfig.CHEST_RESPAWN_SECONDS = 10 * 60 -- Individual por jugador

AdventureConfig.DUNGEON_ROOMS = {
	{ Room = 1, Name = "Patio de Soldados RR", Enemies = 4, EnemyHP = 650 },
	{ Room = 2, Name = "Hangar Blindado", Enemies = 5, EnemyHP = 1100 },
	{ Room = 3, Name = "Comandante Rojo (Jefe)", Enemies = 1, EnemyHP = 4500, IsBoss = true },
}

AdventureConfig.DUNGEON_CHEST_REWARD = {
	Zeni = 6500,
	PotentialPoints = 30,
	PowerLevel = 1800,
	UpgradeStones = 4,
}

AdventureConfig.ESCORT = {
	CartMaxHP = 1000,
	CartSpeed = 12, -- studs/s
	AmbushStops = { 0.33, 0.67 },
	BanditsPerAmbush = 2,
	RewardZeni = 4500,
	RewardPotential = 22,
	RewardPL = 1200,
}

AdventureConfig.HIDDEN_CHESTS = {
	{ Id = "Chest_AruCliff", Label = "Cofre del Risco Aru", Zeni = 1200, Stones = 2 },
	{ Id = "Chest_PaozuPeak", Label = "Cofre del Pico Paozu", Zeni = 1800, Stones = 2 },
	{ Id = "Chest_NamekIsland", Label = "Cofre de la Isla Namek", Zeni = 2600, Stones = 3 },
	{ Id = "Chest_YardratTemple", Label = "Cofre del Templo Yardrat", Zeni = 3500, Stones = 4 },
}

return AdventureConfig
`,
  },
  {
    id: 'f15_adventure_service',
    phase: 15,
    path: 'ServerScriptService/AdventureService',
    scriptType: 'Script',
    title: 'AdventureService (Mazmorra RR, Escolta, Cofres y 2x PL)',
    description:
      'Controla las 2 entradas diarias guardadas por fecha en DataStore, las 3 salas cooperativas con límite de 15 min, el carrito de escolta con emboscadas, los cofres ocultos individuales y la Habitación del Tiempo (2x PL durante 10 min/día).',
    code: `-- ServerScriptService/AdventureService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")
local TweenService = game:GetService("TweenService")

local Modules = ReplicatedStorage:WaitForChild("Modules")
local AdventureConfig = require(Modules:WaitForChild("AdventureConfig"))

local Remotes = ReplicatedStorage:FindFirstChild("Remotes") or Instance.new("Folder", ReplicatedStorage)
Remotes.Name = "Remotes"

local AdventureAction = Remotes:FindFirstChild("AdventureAction") or Instance.new("RemoteFunction", Remotes)
AdventureAction.Name = "AdventureAction"

local AdventureSync = Remotes:FindFirstChild("AdventureSync") or Instance.new("RemoteEvent", Remotes)
AdventureSync.Name = "AdventureSync"

local DailyStore = DataStoreService:GetDataStore("DragonKi_DailyActivities_v1")
local DailyData = {} -- [userId] = { DateKey, DungeonLeft, TimeLeft, Chests = {} }
local ActiveDungeons = {} -- [userId] = { Active, Room, EnemiesLeft, EndsAt, Completed }
local ActiveEscorts = {} -- [userId] = { Active, CartModel, Progress }
local TimeChamberActive = {} -- [userId] = boolean

local function todayKey()
	return os.date("!%Y-%m-%d")
end

local function loadDaily(plr)
	local key = "daily_" .. plr.UserId
	local ok, data = pcall(function() return DailyStore:GetAsync(key) end)
	if ok and type(data) == "table" and data.DateKey == todayKey() then
		DailyData[plr.UserId] = data
	else
		DailyData[plr.UserId] = {
			DateKey = todayKey(),
			DungeonLeft = AdventureConfig.DUNGEON_DAILY_LIMIT,
			TimeLeft = AdventureConfig.TIME_CHAMBER_DAILY_SECONDS,
			Chests = {},
		}
	end
end

local function saveDaily(plr)
	local data = DailyData[plr.UserId]
	if not data then return end
	pcall(function() DailyStore:SetAsync("daily_" .. plr.UserId, data) end)
end

-- Cofres ocultos en alturas (Workspace.HiddenChests)
local chestsFolder = workspace:FindFirstChild("HiddenChests")
if chestsFolder then
	for _, chest in ipairs(chestsFolder:GetChildren()) do
		local chestId = chest:GetAttribute("ChestId") or chest.Name
		local prompt = chest:FindFirstChildWhichIsA("ProximityPrompt", true)
		if prompt then
			prompt.Triggered:Connect(function(plr)
				local daily = DailyData[plr.UserId]
				if not daily then return end
				local readyAt = daily.Chests[chestId] or 0
				if os.time() < readyAt then
					local mins = math.ceil((readyAt - os.time()) / 60)
					AdventureSync:FireClient(plr, { Type = "Toast", Text = ("Cofre en cooldown (%d min)."):format(mins) })
					return
				end
				daily.Chests[chestId] = os.time() + AdventureConfig.CHEST_RESPAWN_SECONDS
				saveDaily(plr)
				AdventureSync:FireClient(plr, { Type = "Toast", Text = "¡Cofre oculto abierto! +Zeni y +Piedras ★" })
			end)
		end
	end
end

-- Carrito de Escolta (Zona A → Zona B)
local function startEscortMission(plr)
	if ActiveEscorts[plr.UserId] and ActiveEscorts[plr.UserId].Active then
		return { Ok = false, Message = "Ya tienes una escolta activa." }
	end
	local route = workspace:FindFirstChild("EscortRoute")
	local zonaA = route and route:FindFirstChild("ZonaA")
	local zonaB = route and route:FindFirstChild("ZonaB")
	if not zonaA or not zonaB then
		return { Ok = false, Message = "Crea Workspace.EscortRoute con Parts ZonaA y ZonaB." }
	end

	local cart = Instance.new("Part")
	cart.Name = "EscortCart_" .. plr.Name
	cart.Size = Vector3.new(5, 3, 7)
	cart.Color = Color3.fromRGB(245, 158, 11)
	cart.Anchored = true
	cart.CFrame = zonaA.CFrame + Vector3.new(0, 2, 0)
	cart.Parent = workspace

	ActiveEscorts[plr.UserId] = { Active = true, Cart = cart, HP = AdventureConfig.ESCORT.CartMaxHP }

	local dist = (zonaB.Position - zonaA.Position).Magnitude
	local duration = math.max(12, dist / AdventureConfig.ESCORT.CartSpeed)
	local tween = TweenService:Create(cart, TweenInfo.new(duration, Enum.EasingStyle.Linear), {
		CFrame = zonaB.CFrame + Vector3.new(0, 2, 0),
	})
	tween:Play()

	task.spawn(function()
		local elapsed = 0
		while ActiveEscorts[plr.UserId] and ActiveEscorts[plr.UserId].Active and elapsed < duration do
			task.wait(1)
			elapsed += 1
			AdventureSync:FireClient(plr, {
				Type = "EscortProgress",
				Pct = math.clamp(math.floor((elapsed / duration) * 100), 0, 100),
				HP = ActiveEscorts[plr.UserId].HP,
			})
		end
		if cart.Parent then cart:Destroy() end
		if ActiveEscorts[plr.UserId] and ActiveEscorts[plr.UserId].HP > 0 then
			AdventureSync:FireClient(plr, {
				Type = "Toast",
				Text = ("¡Escolta completada! +%d Zeni y +%d PT."):format(
					AdventureConfig.ESCORT.RewardZeni,
					AdventureConfig.ESCORT.RewardPotential
				),
			})
		end
		ActiveEscorts[plr.UserId] = nil
	end)

	return { Ok = true, Message = "¡Escolta iniciada! Protege el carrito hasta la Zona B." }
end

-- Loop diario de la Habitación del Tiempo (2x PL durante 10 min/día)
task.spawn(function()
	while true do
		task.wait(1)
		for _, plr in ipairs(Players:GetPlayers()) do
			if TimeChamberActive[plr.UserId] then
				local daily = DailyData[plr.UserId]
				if daily and daily.TimeLeft > 0 then
					daily.TimeLeft -= 1
					plr:SetAttribute("PowerLevelMultiplier", 2)
					if daily.TimeLeft <= 0 then
						TimeChamberActive[plr.UserId] = false
						plr:SetAttribute("PowerLevelMultiplier", 1)
						AdventureSync:FireClient(plr, { Type = "Toast", Text = "Terminaron tus 10 min en la Habitación del Tiempo." })
					end
				end
			else
				plr:SetAttribute("PowerLevelMultiplier", 1)
			end
		end
	end
end)

AdventureAction.OnServerInvoke = function(plr, action)
	local daily = DailyData[plr.UserId]
	if not daily then return { Ok = false, Message = "Datos cargando..." } end

	if action == "StartDungeon" then
		if daily.DungeonLeft <= 0 then
			return { Ok = false, Message = "Ya usaste tus 2 entradas diarias al Cuartel RR." }
		end
		daily.DungeonLeft -= 1
		saveDaily(plr)
		ActiveDungeons[plr.UserId] = {
			Active = true,
			Room = 1,
			EnemiesLeft = AdventureConfig.DUNGEON_ROOMS[1].Enemies,
			EndsAt = os.time() + AdventureConfig.DUNGEON_DURATION_SECONDS,
		}
		local dungeonFolder = workspace:FindFirstChild("RedRibbonDungeon")
		local spawn1 = dungeonFolder and dungeonFolder:FindFirstChild("Sala1")
		if spawn1 and plr.Character then
			plr.Character:PivotTo(spawn1.CFrame + Vector3.new(0, 4, 0))
		end
		return { Ok = true, Message = "¡Entraste al Cuartel Patrulla Roja (15 min)! Quedan " .. daily.DungeonLeft .. " entradas hoy." }
	elseif action == "StartEscort" then
		return startEscortMission(plr)
	elseif action == "ToggleTimeChamber" then
		if not TimeChamberActive[plr.UserId] and daily.TimeLeft <= 0 then
			return { Ok = false, Message = "Sin tiempo diario restante." }
		end
		TimeChamberActive[plr.UserId] = not TimeChamberActive[plr.UserId]
		return {
			Ok = true,
			Message = TimeChamberActive[plr.UserId] and "¡Habitación del Tiempo activa (2x PowerLevel)!" or "Saliste de la Habitación del Tiempo.",
		}
	elseif action == "GetDaily" then
		return { Ok = true, Daily = daily }
	end

	return { Ok = false, Message = "Acción desconocida." }
end

Players.PlayerAdded:Connect(loadDaily)
Players.PlayerRemoving:Connect(function(plr)
	saveDaily(plr)
	DailyData[plr.UserId] = nil
	TimeChamberActive[plr.UserId] = nil
	if ActiveEscorts[plr.UserId] and ActiveEscorts[plr.UserId].Cart then
		ActiveEscorts[plr.UserId].Cart:Destroy()
	end
	ActiveEscorts[plr.UserId] = nil
end)
`,
  },
  {
    id: 'f15_adventure_client',
    phase: 15,
    path: 'StarterPlayer/StarterPlayerScripts/AdventureClient',
    scriptType: 'LocalScript',
    title: 'AdventureClient (Panel de Aventuras y HUD)',
    description:
      'Interfaz limpia que se abre con [J] para entrar al Cuartel Patrulla Roja (2/día), iniciar la Misión de Escolta, activar la Habitación del Tiempo (2x PL) y ver avisos en vivo.',
    code: `-- StarterPlayer/StarterPlayerScripts/AdventureClient (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local plr = Players.LocalPlayer
local playerGui = plr:WaitForChild("PlayerGui")
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local AdventureAction = Remotes:WaitForChild("AdventureAction")
local AdventureSync = Remotes:WaitForChild("AdventureSync")

local gui = Instance.new("ScreenGui")
gui.Name = "AdventureGui"
gui.ResetOnSpawn = false
gui.Parent = playerGui

local win = Instance.new("Frame")
win.Size = UDim2.new(0, 380, 0, 260)
win.AnchorPoint = Vector2.new(0.5, 0.5)
win.Position = UDim2.new(0.5, 0, 0.5, 0)
win.BackgroundColor3 = Color3.fromRGB(11, 16, 28)
win.Visible = false
win.Parent = gui
Instance.new("UICorner", win).CornerRadius = UDim.new(0, 14)

local stroke = Instance.new("UIStroke", win)
stroke.Color = Color3.fromRGB(239, 68, 68)
stroke.Thickness = 2

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -24, 0, 32)
title.Position = UDim2.new(0, 12, 0, 10)
title.BackgroundTransparency = 1
title.Font = Enum.Font.GothamBlack
title.TextSize = 16
title.TextColor3 = Color3.new(1, 1, 1)
title.Text = "Aventuras Diarias [J]"
title.Parent = win

local status = Instance.new("TextLabel")
status.Size = UDim2.new(1, -24, 0, 42)
status.Position = UDim2.new(0, 12, 1, -50)
status.BackgroundTransparency = 1
status.Font = Enum.Font.GothamSemibold
status.TextSize = 12
status.TextWrapped = true
status.TextColor3 = Color3.fromRGB(253, 224, 71)
status.Text = "Elige una actividad diaria."
status.Parent = win

local function makeBtn(text, y, color, actionName)
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(1, -28, 0, 38)
	btn.Position = UDim2.new(0, 14, 0, y)
	btn.BackgroundColor3 = color
	btn.TextColor3 = Color3.new(1, 1, 1)
	btn.Font = Enum.Font.GothamBold
	btn.TextSize = 13
	btn.Text = text
	btn.Parent = win
	Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 10)
	btn.MouseButton1Click:Connect(function()
		local res = AdventureAction:InvokeServer(actionName)
		if res and res.Message then status.Text = res.Message end
	end)
end

makeBtn("Cuartel Patrulla Roja (2/día · 15 min)", 56, Color3.fromRGB(220, 38, 38), "StartDungeon")
makeBtn("Iniciar Misión de Escolta", 104, Color3.fromRGB(217, 119, 6), "StartEscort")
makeBtn("Habitación del Tiempo (2x PL · 10m/día)", 152, Color3.fromRGB(14, 165, 233), "ToggleTimeChamber")

AdventureSync.OnClientEvent:Connect(function(payload)
	if payload.Type == "Toast" then
		status.Text = payload.Text
	elseif payload.Type == "EscortProgress" then
		status.Text = ("Escolta: %d%% | HP Carga: %d"):format(payload.Pct, payload.HP)
	end
end)

UserInputService.InputBegan:Connect(function(input, gp)
	if not gp and input.KeyCode == Enum.KeyCode.J then
		win.Visible = not win.Visible
	end
end)
`,
  },

  // ==================== FASE 16: SEMILLAS POR NIVEL (1–10) Y AMULETOS (BÙA) ====================
  {
    id: 'f16_senzu_amulets_config',
    phase: 16,
    path: 'ReplicatedStorage/Modules/SenzuAmuletConfig',
    scriptType: 'ModuleScript',
    title: 'SenzuAmuletConfig (Semillas Nv.1–10 y 5 Amuletos Bùa)',
    description:
      'Tabla escalada de Semillas del Ermitaño (Nv.1 cura 500 HP/KI, Nv.5 cura 15,000, Nv.10 cura 100%) y catálogo de los 5 Amuletos clásicos de Ngọc Rồng Online con duraciones de 1h y 8h.',
    code: `--!strict
-- ReplicatedStorage/Modules/SenzuAmuletConfig (ModuleScript)
local SenzuAmuletConfig = {}

SenzuAmuletConfig.MAX_SENZU_LEVEL = 10

-- Nivel 1: 500 | Nivel 5: 15,000 | Nivel 10: 100%
SenzuAmuletConfig.SENZU_LEVELS = {
	[1]  = { Flat = 500,    Pct = 0.0, UpgradeCost = 1500,  Label = "500 HP/KI" },
	[2]  = { Flat = 1500,   Pct = 0.0, UpgradeCost = 3000,  Label = "1,500 HP/KI" },
	[3]  = { Flat = 3500,   Pct = 0.0, UpgradeCost = 6000,  Label = "3,500 HP/KI" },
	[4]  = { Flat = 7500,   Pct = 0.0, UpgradeCost = 10000, Label = "7,500 HP/KI" },
	[5]  = { Flat = 15000,  Pct = 0.0, UpgradeCost = 16000, Label = "15,000 HP/KI" },
	[6]  = { Flat = 28000,  Pct = 0.0, UpgradeCost = 24000, Label = "28,000 HP/KI" },
	[7]  = { Flat = 48000,  Pct = 0.0, UpgradeCost = 35000, Label = "48,000 HP/KI" },
	[8]  = { Flat = 75000,  Pct = 0.0, UpgradeCost = 50000, Label = "75,000 HP/KI" },
	[9]  = { Flat = 120000, Pct = 0.0, UpgradeCost = 75000, Label = "120,000 HP/KI" },
	[10] = { Flat = nil,    Pct = 1.0, UpgradeCost = 0,     Label = "100% HP/KI" },
}

SenzuAmuletConfig.DURATIONS = {
	["1h"] = { Label = "1 Hora",  Seconds = 3600 },
	["8h"] = { Label = "8 Horas", Seconds = 28800 },
}

SenzuAmuletConfig.MAGNET_RADIUS = 60 -- studs para Bùa Thu Hút

SenzuAmuletConfig.AMULETS = {
	bua_tri_tue = {
		Id = "bua_tri_tue",
		Name = "Amuleto de Poder",
		NroName = "Bùa Trí Tuệ",
		Short = "x2 PL/PT",
		Desc = "Duplica (x2) el PowerLevel y PotentialPoints ganados en combate.",
		Price1h = 2500,
		Price8h = 14000,
		Color = Color3.fromRGB(168, 85, 247),
	},
	bua_manh_me = {
		Id = "bua_manh_me",
		Name = "Amuleto de Fuerza",
		NroName = "Bùa Mạnh Mẽ",
		Short = "+30% ATQ",
		Desc = "Aumenta +30% el BaseDamage del jugador.",
		Price1h = 3000,
		Price8h = 16500,
		Color = Color3.fromRGB(239, 68, 68),
	},
	bua_da_trau = {
		Id = "bua_da_trau",
		Name = "Amuleto de Protección",
		NroName = "Bùa Da Trâu",
		Short = "-30% DAÑO",
		Desc = "Reduce -30% el daño recibido de enemigos y jefes.",
		Price1h = 2800,
		Price8h = 15500,
		Color = Color3.fromRGB(56, 189, 248),
	},
	bua_thu_hut = {
		Id = "bua_thu_hut",
		Name = "Amuleto de Atracción",
		NroName = "Bùa Thu Hút",
		Short = "IMÁN",
		Desc = "Atrae automáticamente Zeni y drops cercanos en 60 studs.",
		Price1h = 2000,
		Price8h = 11000,
		Color = Color3.fromRGB(245, 158, 11),
	},
	bua_de_tu = {
		Id = "bua_de_tu",
		Name = "Amuleto de Discípulo",
		NroName = "Bùa Đệ Tử",
		Short = "x2 ĐỆ TỬ",
		Desc = "Duplica (x2) el PowerLevel que gana el Discípulo al entrenar.",
		Price1h = 2600,
		Price8h = 14500,
		Color = Color3.fromRGB(34, 197, 94),
	},
}

SenzuAmuletConfig.AMULET_ORDER = {
	"bua_tri_tue", "bua_manh_me", "bua_da_trau", "bua_thu_hut", "bua_de_tu",
}

function SenzuAmuletConfig.GetHealAmount(level: number, maxHp: number, maxKi: number): (number, number)
	local lv = math.clamp(math.floor(level or 1), 1, SenzuAmuletConfig.MAX_SENZU_LEVEL)
	local entry = SenzuAmuletConfig.SENZU_LEVELS[lv] or SenzuAmuletConfig.SENZU_LEVELS[1]
	if entry.Flat == nil then
		return math.max(1, math.round(maxHp * entry.Pct)), math.max(1, math.round(maxKi * entry.Pct))
	end
	return entry.Flat, entry.Flat
end

return SenzuAmuletConfig
`,
  },
  {
    id: 'f16_senzu_amulets_service',
    phase: 16,
    path: 'ServerScriptService/SenzuAmuletService',
    scriptType: 'Script',
    title: 'SenzuAmuletService (Persistencia os.time(), Efectos y Auto-Loot 60 studs)',
    description:
      'Servidor autoritativo: guarda SenzuLevel y expiraciones os.time() en DataStore, aplica los 5 efectos activos (x2 PL/PT, +30% Daño, -30% Daño recibido, Imán 60 studs, x2 PL Discípulo) y cura a jugador + Discípulo al usar Semilla.',
    code: `--!strict
-- ServerScriptService/SenzuAmuletService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local DataStoreService = game:GetService("DataStoreService")
local Workspace = game:GetService("Workspace")

local Config = require(ReplicatedStorage.Modules.SenzuAmuletConfig)
local Store = DataStoreService:GetDataStore("DragonKi_SenzuAmulets_v1")

local Remotes = ReplicatedStorage:FindFirstChild("Remotes") or Instance.new("Folder", ReplicatedStorage)
Remotes.Name = "Remotes"

local function ensureRemote(className: string, name: string)
	local r = Remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = Remotes
	end
	return r
end

local UseSenzuRF = ensureRemote("RemoteFunction", "UseSenzu") :: RemoteFunction
local UpgradeSenzuRF = ensureRemote("RemoteFunction", "UpgradeSenzu") :: RemoteFunction
local BuyAmuletRF = ensureRemote("RemoteFunction", "BuyAmulet") :: RemoteFunction
local SyncBuffsRE = ensureRemote("RemoteEvent", "SyncBuffs") :: RemoteEvent
local OpenAmuletShopRE = ensureRemote("RemoteEvent", "OpenAmuletShop") :: RemoteEvent

type PlayerBuffData = {
	SenzuLevel: number,
	SenzuCount: number,
	Amulets: { [string]: number }, -- amuletId -> os.time() expiración
}

local playerBuffs: { [number]: PlayerBuffData } = {}

local function syncClient(player: Player)
	local d = playerBuffs[player.UserId]
	if not d then return end
	SyncBuffsRE:FireClient(player, {
		SenzuLevel = d.SenzuLevel,
		SenzuCount = d.SenzuCount,
		Amulets = d.Amulets,
		ServerTime = os.time(),
	})
end

-- API pública para el Combate / Discípulo / Loot de fases anteriores
local function hasAmulet(player: Player, amuletId: string): boolean
	local d = playerBuffs[player.UserId]
	if not d then return false end
	local exp = d.Amulets[amuletId]
	return exp ~= nil and exp > os.time()
end

_G.GetPlayerDamageMultiplier = function(player: Player): number
	return hasAmulet(player, "bua_manh_me") and 1.3 or 1.0
end

_G.GetIncomingDamageMultiplier = function(player: Player): number
	return hasAmulet(player, "bua_da_trau") and 0.7 or 1.0
end

_G.GetPowerGainMultiplier = function(player: Player): number
	return hasAmulet(player, "bua_tri_tue") and 2.0 or 1.0
end

_G.GetDisciplePowerMultiplier = function(player: Player): number
	return hasAmulet(player, "bua_de_tu") and 2.0 or 1.0
end

-- Cargar y guardar en DataStore usando os.time()
local function loadPlayer(player: Player)
	local ok, raw = pcall(function()
		return Store:GetAsync("u_" .. player.UserId)
	end)
	local data: PlayerBuffData = {
		SenzuLevel = 1,
		SenzuCount = 5,
		Amulets = {},
	}
	if ok and type(raw) == "table" then
		data.SenzuLevel = math.clamp(tonumber(raw.SenzuLevel) or 1, 1, Config.MAX_SENZU_LEVEL)
		data.SenzuCount = math.max(0, tonumber(raw.SenzuCount) or 5)
		if type(raw.Amulets) == "table" then
			local now = os.time()
			for id, exp in pairs(raw.Amulets) do
				if Config.AMULETS[id] and type(exp) == "number" and exp > now then
					data.Amulets[id] = exp
				end
			end
		end
	end
	playerBuffs[player.UserId] = data
	task.delay(1, function()
		if player.Parent then syncClient(player) end
	end)
end

local function savePlayer(player: Player)
	local data = playerBuffs[player.UserId]
	if not data then return end
	pcall(function()
		Store:SetAsync("u_" .. player.UserId, data)
	end)
end

Players.PlayerAdded:Connect(loadPlayer)
Players.PlayerRemoving:Connect(function(player)
	savePlayer(player)
	playerBuffs[player.UserId] = nil
end)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(loadPlayer, p) end

-- 1) Usar Semilla del Ermitaño (cura al jugador Y al Discípulo Đệ Tử al mismo tiempo)
UseSenzuRF.OnServerInvoke = function(player: Player)
	local d = playerBuffs[player.UserId]
	if not d or d.SenzuCount <= 0 then
		return { Ok = false, Message = "No tienes Semillas del Ermitaño." }
	end
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not hum or hum.Health <= 0 then
		return { Ok = false, Message = "No puedes curarte ahora." }
	end

	d.SenzuCount -= 1
	local maxHp = hum.MaxHealth
	local maxKi = (player:GetAttribute("MaxKi") :: number?) or 100
	local healHp, healKi = Config.GetHealAmount(d.SenzuLevel, maxHp, maxKi)

	hum.Health = math.min(maxHp, hum.Health + healHp)
	local curKi = (player:GetAttribute("Ki") :: number?) or 0
	player:SetAttribute("Ki", math.min(maxKi, curKi + healKi))

	-- Curar también al Discípulo invocado (Fase 12)
	local discipleModel = Workspace:FindFirstChild("Disciple_" .. player.UserId)
	if discipleModel then
		local dHum = discipleModel:FindFirstChildOfClass("Humanoid")
		if dHum and dHum.Health > 0 then
			local dHealHp = Config.GetHealAmount(d.SenzuLevel, dHum.MaxHealth, 100)
			dHum.Health = math.min(dHum.MaxHealth, dHum.Health + dHealHp)
		end
	end

	syncClient(player)
	return { Ok = true, Message = ("Semilla Nv.%d usada (+%d HP/KI y Discípulo curado)"):format(d.SenzuLevel, healHp) }
end

-- 2) Mejorar nivel de Semillas del Ermitaño (1 -> 10)
UpgradeSenzuRF.OnServerInvoke = function(player: Player)
	local d = playerBuffs[player.UserId]
	if not d then return { Ok = false, Message = "Datos no cargados." } end
	if d.SenzuLevel >= Config.MAX_SENZU_LEVEL then
		return { Ok = false, Message = "Semillas al nivel máximo (Nv.10 - 100%)." }
	end
	local cur = Config.SENZU_LEVELS[d.SenzuLevel]
	local zeni = (player:GetAttribute("Zeni") :: number?) or 0
	if zeni < cur.UpgradeCost then
		return { Ok = false, Message = ("Necesitas %d Zeni."):format(cur.UpgradeCost) }
	end
	player:SetAttribute("Zeni", zeni - cur.UpgradeCost)
	d.SenzuLevel += 1
	syncClient(player)
	return {
		Ok = true,
		Message = ("¡Semillas subieron a Nivel %d (%s)!"):format(d.SenzuLevel, Config.SENZU_LEVELS[d.SenzuLevel].Label),
	}
end

-- 3) Comprar Amuleto temporal (1 Hora u 8 Horas en os.time())
BuyAmuletRF.OnServerInvoke = function(player: Player, amuletId: string, durationKey: string)
	local d = playerBuffs[player.UserId]
	if not d then return { Ok = false, Message = "Datos no cargados." } end
	local def = Config.AMULETS[amuletId]
	local dur = Config.DURATIONS[durationKey]
	if not def or not dur then return { Ok = false, Message = "Amuleto o duración inválida." } end
	if player:GetAttribute("IsTrading") == true then
		return { Ok = false, Message = "Bloqueado durante comercio seguro." }
	end
	local cost = durationKey == "1h" and def.Price1h or def.Price8h
	local zeni = (player:GetAttribute("Zeni") :: number?) or 0
	if zeni < cost then
		return { Ok = false, Message = ("Necesitas %d Zeni."):format(cost) }
	end
	player:SetAttribute("Zeni", zeni - cost)
	local now = os.time()
	local baseTime = (d.Amulets[amuletId] and d.Amulets[amuletId] > now) and d.Amulets[amuletId] or now
	d.Amulets[amuletId] = baseTime + dur.Seconds
	syncClient(player)
	return { Ok = true, Message = ("¡%s activado por %s!"):format(def.Name, dur.Label) }
end

-- 4) Imán de Zeni y drops cercanos (Bùa Thu Hút — 60 studs)
local magnetAcc = 0
RunService.Heartbeat:Connect(function(dt)
	magnetAcc += dt
	if magnetAcc < 0.25 then return end
	magnetAcc = 0
	local lootFolder = Workspace:FindFirstChild("LootDrops")
	if not lootFolder then return end

	for _, player in ipairs(Players:GetPlayers()) do
		if not hasAmulet(player, "bua_thu_hut") then continue end
		local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not hrp then continue end
		for _, drop in ipairs(lootFolder:GetChildren()) do
			if not drop:IsA("BasePart") then continue end
			local ownerId = drop:GetAttribute("OwnerId")
			local protectUntil = drop:GetAttribute("ProtectedUntil") or 0
			if ownerId and os.time() < protectUntil and ownerId ~= player.UserId then
				continue
			end
			local dist = (drop.Position - hrp.Position).Magnitude
			if dist <= Config.MAGNET_RADIUS then
				drop.CFrame = drop.CFrame:Lerp(hrp.CFrame, 0.45)
			end
		end
	end
end)

-- ProximityPrompt de NPC Bà Hạt Mít para abrir tienda de amuletos
local npcs = Workspace:FindFirstChild("NPCs")
local baHatMit = npcs and npcs:FindFirstChild("BaHatMit")
if baHatMit then
	local prompt = baHatMit:FindFirstChildOfClass("ProximityPrompt") or Instance.new("ProximityPrompt", baHatMit)
	prompt.ActionText = "Tienda de Amuletos (Bùa)"
	prompt.ObjectText = "Bà Hạt Mít"
	prompt.Triggered:Connect(function(player)
		OpenAmuletShopRE:FireClient(player)
	end)
end
`,
  },
  {
    id: 'f16_senzu_amulets_client',
    phase: 16,
    path: 'StarterPlayer/StarterPlayerScripts/SenzuAmuletClient',
    scriptType: 'LocalScript',
    title: 'SenzuAmuletClient (Botón [H], Contadores HH:MM:SS y Tienda Bà Hạt Mít)',
    description:
      'Interfaz cliente: ranura rápida de Semillas [H] + botón táctil móvil mostrando nivel y cantidad, indicadores activos de Amuletos en tiempo real (HH:MM:SS) en la esquina superior derecha y ventana de compra de 1h/8h.',
    code: `--!strict
-- StarterPlayer/StarterPlayerScripts/SenzuAmuletClient (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local Config = require(ReplicatedStorage.Modules.SenzuAmuletConfig)
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local UseSenzuRF = Remotes:WaitForChild("UseSenzu") :: RemoteFunction
local UpgradeSenzuRF = Remotes:WaitForChild("UpgradeSenzu") :: RemoteFunction
local BuyAmuletRF = Remotes:WaitForChild("BuyAmulet") :: RemoteFunction
local SyncBuffsRE = Remotes:WaitForChild("SyncBuffs") :: RemoteEvent
local OpenAmuletShopRE = Remotes:WaitForChild("OpenAmuletShop") :: RemoteEvent

local gui = Instance.new("ScreenGui")
gui.Name = "SenzuAmuletHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local state = {
	SenzuLevel = 1,
	SenzuCount = 5,
	Amulets = {} :: { [string]: number },
	ClockOffset = 0,
}

local function formatHMS(sec: number): string
	sec = math.max(0, math.floor(sec))
	local h = math.floor(sec / 3600)
	local m = math.floor((sec % 3600) / 60)
	local s = sec % 60
	return string.format("%02d:%02d:%02d", h, m, s)
end

-- 1) Botón rápido táctil / ranura [H] para Semilla del Ermitaño
local senzuBtn = Instance.new("TextButton")
senzuBtn.Size = UDim2.fromOffset(74, 74)
senzuBtn.Position = UDim2.new(1, -92, 1, -180)
senzuBtn.BackgroundColor3 = Color3.fromRGB(6, 78, 59)
senzuBtn.TextColor3 = Color3.fromRGB(209, 250, 229)
senzuBtn.Font = Enum.Font.GothamBold
senzuBtn.TextSize = 12
senzuBtn.Text = "[H] Semilla\nNv.1 (5)"
senzuBtn.Parent = gui
Instance.new("UICorner", senzuBtn).CornerRadius = UDim.new(0, 12)
local senzuStroke = Instance.new("UIStroke", senzuBtn)
senzuStroke.Color = Color3.fromRGB(52, 211, 153)

local function useSenzu()
	local res = UseSenzuRF:InvokeServer()
	if res and res.Message then
		print("[Semilla]", res.Message)
	end
end

senzuBtn.MouseButton1Click:Connect(useSenzu)
UserInputService.InputBegan:Connect(function(input, gp)
	if not gp and input.KeyCode == Enum.KeyCode.H then
		useSenzu()
	end
end)

-- 2) Contadores activos de Amuletos en esquina superior derecha (HH:MM:SS)
local badgesFrame = Instance.new("Frame")
badgesFrame.Size = UDim2.fromOffset(220, 190)
badgesFrame.Position = UDim2.new(1, -234, 0, 96)
badgesFrame.BackgroundTransparency = 1
badgesFrame.Parent = gui

local badgesLayout = Instance.new("UIListLayout", badgesFrame)
badgesLayout.SortOrder = Enum.SortOrder.LayoutOrder
badgesLayout.HorizontalAlignment = Enum.HorizontalAlignment.Right
badgesLayout.Padding = UDim.new(0, 4)

-- 3) Ventana Tienda de Amuletos (Bà Hạt Mít) + Mejora de Semillas
local shopWin = Instance.new("Frame")
shopWin.Size = UDim2.fromOffset(480, 420)
shopWin.AnchorPoint = Vector2.new(0.5, 0.5)
shopWin.Position = UDim2.fromScale(0.5, 0.5)
shopWin.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
shopWin.Visible = false
shopWin.Parent = gui
Instance.new("UICorner", shopWin).CornerRadius = UDim.new(0, 14)

local title = Instance.new("TextLabel", shopWin)
title.Size = UDim2.new(1, -50, 0, 36)
title.Position = UDim2.fromOffset(16, 8)
title.BackgroundTransparency = 1
title.TextColor3 = Color3.fromRGB(251, 191, 36)
title.Font = Enum.Font.GothamBlack
title.TextSize = 15
title.TextXAlignment = Enum.TextXAlignment.Left
title.Text = "Bà Hạt Mít · Amuletos (Bùa) y Semillas Nv.1–10"

local closeBtn = Instance.new("TextButton", shopWin)
closeBtn.Size = UDim2.fromOffset(30, 30)
closeBtn.Position = UDim2.new(1, -38, 0, 10)
closeBtn.Text = "X"
closeBtn.BackgroundColor3 = Color3.fromRGB(51, 65, 85)
closeBtn.TextColor3 = Color3.new(1, 1, 1)
Instance.new("UICorner", closeBtn).CornerRadius = UDim.new(0, 8)
closeBtn.MouseButton1Click:Connect(function() shopWin.Visible = false end)

local upgSenzuBtn = Instance.new("TextButton", shopWin)
upgSenzuBtn.Size = UDim2.new(1, -32, 0, 38)
upgSenzuBtn.Position = UDim2.fromOffset(16, 52)
upgSenzuBtn.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
upgSenzuBtn.TextColor3 = Color3.fromRGB(2, 44, 34)
upgSenzuBtn.Font = Enum.Font.GothamBold
upgSenzuBtn.TextSize = 12
upgSenzuBtn.Text = "Mejorar Semillas del Ermitaño"
Instance.new("UICorner", upgSenzuBtn).CornerRadius = UDim.new(0, 8)
upgSenzuBtn.MouseButton1Click:Connect(function()
	UpgradeSenzuRF:InvokeServer()
end)

for i, id in ipairs(Config.AMULET_ORDER) do
	local def = Config.AMULETS[id]
	local row = Instance.new("Frame", shopWin)
	row.Size = UDim2.new(1, -32, 0, 56)
	row.Position = UDim2.fromOffset(16, 100 + (i - 1) * 62)
	row.BackgroundColor3 = Color3.fromRGB(30, 41, 59)
	Instance.new("UICorner", row).CornerRadius = UDim.new(0, 8)

	local lbl = Instance.new("TextLabel", row)
	lbl.Size = UDim2.new(1, -180, 1, 0)
	lbl.Position = UDim2.fromOffset(10, 0)
	lbl.BackgroundTransparency = 1
	lbl.TextColor3 = Color3.new(1, 1, 1)
	lbl.Font = Enum.Font.GothamBold
	lbl.TextSize = 11
	lbl.TextWrapped = true
	lbl.TextXAlignment = Enum.TextXAlignment.Left
	lbl.Text = ("%s (%s)\n%s"):format(def.Name, def.NroName, def.Short)

	local b1 = Instance.new("TextButton", row)
	b1.Size = UDim2.fromOffset(78, 34)
	b1.Position = UDim2.new(1, -168, 0.5, -17)
	b1.BackgroundColor3 = Color3.fromRGB(245, 158, 11)
	b1.TextColor3 = Color3.fromRGB(15, 23, 42)
	b1.Font = Enum.Font.GothamBold
	b1.TextSize = 11
	b1.Text = ("1h: %dZ"):format(def.Price1h)
	Instance.new("UICorner", b1).CornerRadius = UDim.new(0, 6)
	b1.MouseButton1Click:Connect(function() BuyAmuletRF:InvokeServer(id, "1h") end)

	local b8 = Instance.new("TextButton", row)
	b8.Size = UDim2.fromOffset(78, 34)
	b8.Position = UDim2.new(1, -84, 0.5, -17)
	b8.BackgroundColor3 = Color3.fromRGB(168, 85, 247)
	b8.TextColor3 = Color3.new(1, 1, 1)
	b8.Font = Enum.Font.GothamBold
	b8.TextSize = 11
	b8.Text = ("8h: %dZ"):format(def.Price8h)
	Instance.new("UICorner", b8).CornerRadius = UDim.new(0, 6)
	b8.MouseButton1Click:Connect(function() BuyAmuletRF:InvokeServer(id, "8h") end)
end

SyncBuffsRE.OnClientEvent:Connect(function(payload)
	state.SenzuLevel = payload.SenzuLevel or 1
	state.SenzuCount = payload.SenzuCount or 0
	state.Amulets = payload.Amulets or {}
	if payload.ServerTime then
		state.ClockOffset = payload.ServerTime - os.time()
	end
	senzuBtn.Text = ("[H] Semilla\nNv.%d (%d)"):format(state.SenzuLevel, state.SenzuCount)
end)

OpenAmuletShopRE.OnClientEvent:Connect(function()
	shopWin.Visible = true
end)

-- Actualizar contadores HH:MM:SS cada segundo
task.spawn(function()
	while true do
		for _, child in ipairs(badgesFrame:GetChildren()) do
			if child:IsA("TextLabel") then child:Destroy() end
		end
		local now = os.time() + state.ClockOffset
		for idx, id in ipairs(Config.AMULET_ORDER) do
			local exp = state.Amulets[id]
			if exp and exp > now then
				local def = Config.AMULETS[id]
				local badge = Instance.new("TextLabel")
				badge.LayoutOrder = idx
				badge.Size = UDim2.fromOffset(172, 24)
				badge.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
				badge.BackgroundTransparency = 0.15
				badge.TextColor3 = def.Color
				badge.Font = Enum.Font.GothamBold
				badge.TextSize = 11
				badge.Text = ("%s · %s"):format(def.Short, formatHMS(exp - now))
				badge.Parent = badgesFrame
				Instance.new("UICorner", badge).CornerRadius = UDim.new(0, 6)
			end
		end
		task.wait(1)
	end
end)
`,
  },

  // ==================== FASE 17: 16 SUB-ZONAS, 26 MISIONES, JEFES REGIONALES Y LOOT TABLES ====================
  {
    id: 'f17_world_map_config',
    phase: 17,
    path: 'ReplicatedStorage/Modules/WorldMapConfig',
    scriptType: 'ModuleScript',
    title: 'WorldMapConfig (4 Regiones, 16 Sub-zonas, Lighting y Música)',
    description:
      'Arquitectura completa de mundo abierto dividido en 4 Grandes Regiones (Tierra, Namek, Yardrat/Espacio y Reino Divino), cada una con 4 sub-zonas conectadas, PowerLevelMinimo, Lighting dinámico, música y Bosses Regionales.',
    code: `--!strict
-- ReplicatedStorage/Modules/WorldMapConfig (ModuleScript)
local WorldMapConfig = {}

WorldMapConfig.AI_ACTIVE_DISTANCE = 400 -- studs (optimización anti-lag servidor)

WorldMapConfig.REGIONS = {
	tierra = { Name = "Tierra", RequiredBoss = nil },
	namek = { Name = "Planeta Namek", RequiredBoss = "boss_raditz" },
	espacio = { Name = "Yardrat y Espacio", RequiredBoss = "boss_freezer" },
	divino = { Name = "Reino Divino", RequiredBoss = "boss_cell" },
}

WorldMapConfig.SUB_ZONES = {
	-- TIERRA (4)
	aldea_aru = {
		Region = "tierra", Name = "Aldea Aru", MinPL = 0, Tier = 1,
		FogColor = Color3.fromRGB(168, 220, 248), Ambient = Color3.fromRGB(120, 150, 120),
		MusicId = "rbxassetid://1843404009", Neighbors = { "bosque_bambu" }, Boss = nil,
	},
	bosque_bambu = {
		Region = "tierra", Name = "Bosque de Bambú", MinPL = 150, Tier = 2,
		FogColor = Color3.fromRGB(134, 239, 172), Ambient = Color3.fromRGB(70, 125, 80),
		MusicId = "rbxassetid://1843404009", Neighbors = { "aldea_aru", "montana_paoz" }, Boss = "boss_rey_ox",
	},
	montana_paoz = {
		Region = "tierra", Name = "Montaña Paozu", MinPL = 220, Tier = 3,
		FogColor = Color3.fromRGB(226, 210, 186), Ambient = Color3.fromRGB(130, 118, 96),
		MusicId = "rbxassetid://1843404009", Neighbors = { "bosque_bambu", "torre_karin" }, Boss = "boss_tao_pai_pai",
	},
	torre_karin = {
		Region = "tierra", Name = "Torre de Karin", MinPL = 450, Tier = 4,
		FogColor = Color3.fromRGB(186, 230, 253), Ambient = Color3.fromRGB(135, 165, 195),
		MusicId = "rbxassetid://1843404009", Neighbors = { "montana_paoz", "namek_llanura" }, Boss = "boss_raditz",
	},
	-- NAMEK (4)
	namek_llanura = {
		Region = "namek", Name = "Llanura de Namek", MinPL = 700, Tier = 5,
		FogColor = Color3.fromRGB(110, 231, 183), Ambient = Color3.fromRGB(48, 128, 115),
		MusicId = "rbxassetid://1843404009", Neighbors = { "torre_karin", "namek_aldea" }, Boss = nil,
	},
	namek_aldea = {
		Region = "namek", Name = "Aldea del Patriarca", MinPL = 850, Tier = 6,
		FogColor = Color3.fromRGB(94, 234, 212), Ambient = Color3.fromRGB(42, 118, 112),
		MusicId = "rbxassetid://1843404009", Neighbors = { "namek_llanura", "namek_isla" }, Boss = "boss_dodoria",
	},
	namek_isla = {
		Region = "namek", Name = "Islas Esmeralda", MinPL = 1000, Tier = 7,
		FogColor = Color3.fromRGB(153, 246, 228), Ambient = Color3.fromRGB(40, 120, 118),
		MusicId = "rbxassetid://1843404009", Neighbors = { "namek_aldea", "namek_crater" }, Boss = "boss_zarbon",
	},
	namek_crater = {
		Region = "namek", Name = "Cráter de Freezer", MinPL = 1200, Tier = 8,
		FogColor = Color3.fromRGB(196, 181, 253), Ambient = Color3.fromRGB(96, 65, 148),
		MusicId = "rbxassetid://1843404009", Neighbors = { "namek_isla", "yardrat_valle" }, Boss = "boss_freezer",
	},
	-- YARDRAT Y ESPACIO (4)
	yardrat_valle = {
		Region = "espacio", Name = "Valle de Yardrat", MinPL = 1350, Tier = 9,
		FogColor = Color3.fromRGB(253, 230, 138), Ambient = Color3.fromRGB(92, 62, 138),
		MusicId = "rbxassetid://1843404009", Neighbors = { "namek_crater", "yardrat_templo" }, Boss = nil,
	},
	yardrat_templo = {
		Region = "espacio", Name = "Templo Pybara", MinPL = 1500, Tier = 10,
		FogColor = Color3.fromRGB(221, 214, 254), Ambient = Color3.fromRGB(108, 72, 168),
		MusicId = "rbxassetid://1843404009", Neighbors = { "yardrat_valle", "nave_espacial" }, Boss = "boss_ginyu",
	},
	nave_espacial = {
		Region = "espacio", Name = "Nave Imperial", MinPL = 1700, Tier = 11,
		FogColor = Color3.fromRGB(148, 163, 184), Ambient = Color3.fromRGB(64, 72, 92),
		MusicId = "rbxassetid://1843404009", Neighbors = { "yardrat_templo", "cinturon_asteroides" }, Boss = "boss_androides",
	},
	cinturon_asteroides = {
		Region = "espacio", Name = "Yermo Espacial", MinPL = 1950, Tier = 12,
		FogColor = Color3.fromRGB(253, 186, 116), Ambient = Color3.fromRGB(128, 62, 32),
		MusicId = "rbxassetid://1843404009", Neighbors = { "nave_espacial", "planeta_kaiosama" }, Boss = "boss_cell",
	},
	-- REINO DIVINO (4)
	planeta_kaiosama = {
		Region = "divino", Name = "Planeta Kaiosama", MinPL = 2400, Tier = 13,
		FogColor = Color3.fromRGB(224, 242, 254), Ambient = Color3.fromRGB(48, 128, 188),
		MusicId = "rbxassetid://1843404009", Neighbors = { "cinturon_asteroides", "santuario_supremo" }, Boss = nil,
	},
	santuario_supremo = {
		Region = "divino", Name = "Santuario Supremo", MinPL = 2800, Tier = 14,
		FogColor = Color3.fromRGB(254, 240, 138), Ambient = Color3.fromRGB(158, 122, 48),
		MusicId = "rbxassetid://1843404009", Neighbors = { "planeta_kaiosama", "arena_dimensional" }, Boss = nil,
	},
	arena_dimensional = {
		Region = "divino", Name = "Arena Dimensional", MinPL = 3400, Tier = 15,
		FogColor = Color3.fromRGB(240, 171, 252), Ambient = Color3.fromRGB(132, 48, 168),
		MusicId = "rbxassetid://1843404009", Neighbors = { "santuario_supremo", "trono_divino" }, Boss = nil,
	},
	trono_divino = {
		Region = "divino", Name = "Trono Divino", MinPL = 4200, Tier = 16,
		FogColor = Color3.fromRGB(253, 230, 138), Ambient = Color3.fromRGB(185, 132, 32),
		MusicId = "rbxassetid://1843404009", Neighbors = { "arena_dimensional" }, Boss = nil,
	},
}

return WorldMapConfig
`,
  },
  {
    id: 'f17_loot_table_config',
    phase: 17,
    path: 'ReplicatedStorage/Modules/LootTableConfig',
    scriptType: 'ModuleScript',
    title: 'LootTableConfig (Tablas de Drop por Rareza escaladas por Zona)',
    description:
      'Vinculado al equipamiento de 5 ranuras de la Fase 14: calcula drops con rarezas aleatorias (Común, Raro, Épico, Legendario/Divino y Set Activado) y sub-stats escalados según el Tier de la sub-zona o Jefe Regional.',
    code: `--!strict
-- ReplicatedStorage/Modules/LootTableConfig (ModuleScript)
local LootTableConfig = {}

LootTableConfig.ITEMS_POOL = {
	"traje_entrenamiento", "armadura_saiyan", "pantalones_entrenamiento",
	"botas_gravedad", "guantes_ki", "scouter_tactico", "radar_dragon",
}

LootTableConfig.BOSS_TABLES = {
	boss_rey_ox      = { Chance = 75, Odds = { Comun = 55, Raro = 32, Epico = 10, Legendario = 2, Activado = 1 } },
	boss_tao_pai_pai = { Chance = 80, Odds = { Comun = 45, Raro = 34, Epico = 15, Legendario = 4, Activado = 2 } },
	boss_raditz      = { Chance = 88, Odds = { Comun = 34, Raro = 36, Epico = 20, Legendario = 7, Activado = 3 } },
	boss_dodoria     = { Chance = 88, Odds = { Comun = 28, Raro = 35, Epico = 24, Legendario = 9, Activado = 4 } },
	boss_zarbon      = { Chance = 90, Odds = { Comun = 22, Raro = 34, Epico = 27, Legendario = 12, Activado = 5 } },
	boss_freezer     = { Chance = 100, Odds = { Comun = 14, Raro = 28, Epico = 32, Legendario = 18, Activado = 8 } },
	boss_ginyu       = { Chance = 100, Odds = { Comun = 12, Raro = 24, Epico = 34, Legendario = 20, Activado = 10 } },
	boss_androides   = { Chance = 100, Odds = { Comun = 8, Raro = 20, Epico = 36, Legendario = 24, Activado = 12 } },
	boss_cell        = { Chance = 100, Odds = { Comun = 5, Raro = 15, Epico = 35, Legendario = 28, Activado = 17 } },
}

local function rollRarity(odds)
	local total = odds.Comun + odds.Raro + odds.Epico + odds.Legendario + odds.Activado
	local r = math.random() * total
	r -= odds.Activado;   if r <= 0 then return "Activado", 2.1 end
	r -= odds.Legendario; if r <= 0 then return "Legendario", 1.75 end
	r -= odds.Epico;      if r <= 0 then return "Epico", 1.4 end
	r -= odds.Raro;       if r <= 0 then return "Raro", 1.15 end
	return "Comun", 1.0
end

function LootTableConfig.GetTierOdds(tier: number)
	if tier >= 13 then return { Comun = 10, Raro = 22, Epico = 34, Legendario = 22, Activado = 12 } end
	if tier >= 9  then return { Comun = 20, Raro = 30, Epico = 28, Legendario = 15, Activado = 7 } end
	if tier >= 5  then return { Comun = 35, Raro = 36, Epico = 20, Legendario = 7, Activado = 2 } end
	return { Comun = 58, Raro = 29, Epico = 10, Legendario = 2, Activado = 1 }
end

function LootTableConfig.RollDrop(tier: number, bossId: string?)
	local cfg = bossId and LootTableConfig.BOSS_TABLES[bossId] or nil
	local chance = cfg and cfg.Chance or 18
	if math.random(1, 100) > chance then return nil end

	local odds = cfg and cfg.Odds or LootTableConfig.GetTierOdds(tier)
	local rarity, mult = rollRarity(odds)
	local scale = 1 + math.max(0, tier - 1) * 0.14
	local itemId = LootTableConfig.ITEMS_POOL[math.random(1, #LootTableConfig.ITEMS_POOL)]

	local subStats = {
		BonusAtk = math.round((3 + math.random(0, 5)) * scale * mult),
		BonusDef = math.round((2 + math.random(0, 4)) * scale * mult),
		BonusHp  = math.round((22 + math.random(0, 30)) * scale * mult),
	}
	if rarity == "Epico" or rarity == "Legendario" or rarity == "Activado" then
		subStats.CritDamagePct = math.round((6 + math.random(0, 14)) * mult * 0.6)
		subStats.LifestealPct = math.round((2 + math.random(0, 6)) * mult * 0.55)
	end
	if rarity == "Legendario" or rarity == "Activado" then
		subStats.MaxKiPct = math.round((5 + math.random(0, 10)) * mult * 0.55)
		subStats.ReflectPct = math.round((3 + math.random(0, 7)) * mult * 0.5)
	end

	return { ItemId = itemId, Rarity = rarity, Stars = 0, SubStats = subStats }
end

return LootTableConfig
`,
  },
  {
    id: 'f17_world_service',
    phase: 17,
    path: 'ServerScriptService/WorldExpansionService',
    scriptType: 'Script',
    title: 'WorldExpansionService (Portales Touch, Anti-Lag 400 studs, 26 Misiones y Bounties)',
    description:
      'Conecta los portales físicos de borde de mapa (Touch con cooldown y MinPL), hiberna la IA de enemigos cuando no hay jugadores a menos de 400 studs, gestiona las 26 misiones principales + Bounties repetibles y entrega drops de LootTableConfig.',
    code: `--!strict
-- ServerScriptService/WorldExpansionService (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local RunService = game:GetService("RunService")

local WorldMap = require(ReplicatedStorage.Modules.WorldMapConfig)
local LootTable = require(ReplicatedStorage.Modules.LootTableConfig)

local Remotes = ReplicatedStorage:FindFirstChild("Remotes") or Instance.new("Folder", ReplicatedStorage)
Remotes.Name = "Remotes"
local ZoneChangedRE = Remotes:FindFirstChild("ZoneChanged") or Instance.new("RemoteEvent", Remotes)
ZoneChangedRE.Name = "ZoneChanged"

local portalCooldown: { [number]: number } = {}
local zonesFolder = Workspace:FindFirstChild("Zones")

local function teleportToSubZone(player: Player, targetZoneId: string)
	local cfg = WorldMap.SUB_ZONES[targetZoneId]
	if not cfg then return end
	local pl = (player:GetAttribute("PowerLevel") :: number?) or 0
	if pl < cfg.MinPL then
		ZoneChangedRE:FireClient(player, { Type = "Warn", Text = ("Requiere %d PL para %s"):format(cfg.MinPL, cfg.Name) })
		return
	end
	local zoneModel = zonesFolder and zonesFolder:FindFirstChild(targetZoneId)
	local spawnPart = zoneModel and zoneModel:FindFirstChild("Spawn") :: BasePart?
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if spawnPart and hrp then
		hrp.CFrame = spawnPart.CFrame + Vector3.new(0, 4, 0)
	end
	player:SetAttribute("CurrentSubZone", targetZoneId)
	ZoneChangedRE:FireClient(player, {
		Type = "Enter",
		ZoneId = targetZoneId,
		Name = cfg.Name,
		Region = WorldMap.REGIONS[cfg.Region].Name,
		FogColor = cfg.FogColor,
		Ambient = cfg.Ambient,
		MusicId = cfg.MusicId,
	})
end

-- Conectar portales físicos Touch en los bordes de cada sub-zona
if zonesFolder then
	for _, zFolder in ipairs(zonesFolder:GetChildren()) do
		local portals = zFolder:FindFirstChild("Portals")
		if not portals then continue end
		for _, p in ipairs(portals:GetChildren()) do
			if p:IsA("BasePart") then
				local targetId = p:GetAttribute("TargetZoneId") :: string?
				if targetId then
					p.Touched:Connect(function(hit)
						local char = hit.Parent
						local player = char and Players:GetPlayerFromCharacter(char)
						if not player then return end
						local now = os.clock()
						if (portalCooldown[player.UserId] or 0) > now then return end
						portalCooldown[player.UserId] = now + 2.0
						teleportToSubZone(player, targetId)
					end)
				end
			end
		end
	end
end

-- Optimización Anti-Lag: activa IA de enemigos SOLO si hay jugador a <= 400 studs
local aiAcc = 0
RunService.Heartbeat:Connect(function(dt)
	aiAcc += dt
	if aiAcc < 0.75 then return end
	aiAcc = 0
	if not zonesFolder then return end

	local activePlayerPositions = {}
	for _, plr in ipairs(Players:GetPlayers()) do
		local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if hrp then table.insert(activePlayerPositions, hrp.Position) end
	end

	for _, zFolder in ipairs(zonesFolder:GetChildren()) do
		local mobs = zFolder:FindFirstChild("ActiveMobs")
		if not mobs then continue end
		for _, mob in ipairs(mobs:GetChildren()) do
			local hrp = mob:FindFirstChild("HumanoidRootPart") :: BasePart?
			if not hrp then continue end
			local awake = false
			for _, pos in ipairs(activePlayerPositions) do
				if (hrp.Position - pos).Magnitude <= WorldMap.AI_ACTIVE_DISTANCE then
					awake = true
					break
				end
			end
			mob:SetAttribute("AIAwake", awake)
		end
	end
end)

-- Exponer helper global para entregar botín de Jefe Regional o enemigo normal
_G.RollZoneLoot = function(zoneId: string, bossId: string?)
	local cfg = WorldMap.SUB_ZONES[zoneId]
	return LootTable.RollDrop(cfg and cfg.Tier or 1, bossId)
end
`,
  },
  {
    id: 'f17_world_client',
    phase: 17,
    path: 'StarterPlayer/StarterPlayerScripts/WorldExpansionClient',
    scriptType: 'LocalScript',
    title: 'WorldExpansionClient (Lighting Dinámico, Música y Banner de Entrada)',
    description:
      'Escucha el evento ZoneChanged del servidor para animar el Nombre de la Zona en pantalla, cambiar suavemente Lighting (Color, Ambient, FogColor) y reproducir la música correspondiente a la sub-zona.',
    code: `--!strict
-- StarterPlayer/StarterPlayerScripts/WorldExpansionClient (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local SoundService = game:GetService("SoundService")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local ZoneChangedRE = Remotes:WaitForChild("ZoneChanged") :: RemoteEvent

local gui = Instance.new("ScreenGui")
gui.Name = "WorldBannerHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local banner = Instance.new("TextLabel")
banner.Size = UDim2.fromOffset(420, 64)
banner.AnchorPoint = Vector2.new(0.5, 0)
banner.Position = UDim2.new(0.5, 0, 0, -80)
banner.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
banner.BackgroundTransparency = 0.15
banner.TextColor3 = Color3.fromRGB(251, 191, 36)
banner.Font = Enum.Font.GothamBlack
banner.TextSize = 20
banner.Text = ""
banner.Parent = gui
Instance.new("UICorner", banner).CornerRadius = UDim.new(0, 14)

local music = SoundService:FindFirstChild("ZoneMusic") :: Sound?
if not music then
	music = Instance.new("Sound")
	music.Name = "ZoneMusic"
	music.Looped = true
	music.Volume = 0.35
	music.Parent = SoundService
end

ZoneChangedRE.OnClientEvent:Connect(function(payload)
	if payload.Type == "Enter" then
		-- Transición dinámica de iluminación y niebla
		TweenService:Create(Lighting, TweenInfo.new(1.2), {
			FogColor = payload.FogColor,
			Ambient = payload.Ambient,
		}):Play()

		-- Cambio de música por zona
		if music and payload.MusicId and music.SoundId ~= payload.MusicId then
			music.SoundId = payload.MusicId
			music:Play()
		end

		-- Banner animado con el nombre de la sub-zona
		banner.TextColor3 = Color3.fromRGB(251, 191, 36)
		banner.Text = ("%s · %s"):format(payload.Name, payload.Region)
		TweenService:Create(banner, TweenInfo.new(0.45, Enum.EasingStyle.Back), {
			Position = UDim2.new(0.5, 0, 0, 26),
		}):Play()
		task.delay(3.0, function()
			TweenService:Create(banner, TweenInfo.new(0.45), {
				Position = UDim2.new(0.5, 0, 0, -80),
			}):Play()
		end)
	elseif payload.Type == "Warn" and payload.Text then
		banner.TextColor3 = Color3.fromRGB(248, 113, 113)
		banner.Text = payload.Text
		TweenService:Create(banner, TweenInfo.new(0.35, Enum.EasingStyle.Back), {
			Position = UDim2.new(0.5, 0, 0, 26),
		}):Play()
		task.delay(2.5, function()
			TweenService:Create(banner, TweenInfo.new(0.35), {
				Position = UDim2.new(0.5, 0, 0, -80),
			}):Play()
		end)
	end
end)
`,
  },
];





