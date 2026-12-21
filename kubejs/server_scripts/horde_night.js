// 7 Days to Mine - 7-Day Horde & Dimension Escalation
const HORDE_INTERVAL = 7;
// Dusk (13000) to dawn (23000) is 10000 day ticks. Time Control runs the night at
// 2 day ticks per server tick (300s night), so the horde lasts 5000 server ticks.
const HORDE_DURATION = 5000;

LevelEvents.tick(event => {
  const { level, server } = event;
  if (level.dimension.toString() !== 'minecraft:overworld') return;

  const dayTime = level.dayTime();
  const day = Math.floor(dayTime / 24000) + 1;
  const timeOfDay = dayTime % 24000;

  if (day % HORDE_INTERVAL !== 0) return;

  // Time Control makes dayTime jump several ticks per server tick, and /time set can
  // skip or rewind values, so use ranges and one persistent fired marker per event per
  // day (a single "last day" value would replay events after a rewind such as 7 -> 14 -> 7).
  const data = server.persistentData;
  const warnedKey = `hordeWarned_${day}`;
  const startedKey = `hordeStarted_${day}`;

  // Dusk warning (from tick 12000, once per horde day)
  if (timeOfDay >= 12000 && timeOfDay < 23000 && !data.getBoolean(warnedKey)) {
    data.putBoolean(warnedKey, true);
    server.tell(Text.red(`Day ${day}: Blood Moon rising. The horde is coming tonight.`));
  }

  // Nightfall start (from tick 13000, once per horde day)
  if (timeOfDay >= 13000 && timeOfDay < 23000 && !data.getBoolean(startedKey)) {
    data.putBoolean(startedKey, true);
    server.players.forEach(player => {
      const dim = player.level.dimension.toString();
      if (dim === 'minecraft:the_nether') {
        player.tell(Text.darkRed('The Nether senses the 7th night. The horde here is relentless!'));
      } else if (dim === 'twilightforest:twilight_forest') {
        player.tell(Text.gold('The Twilight Forest stirs. Horde mobs are empowered!'));
        server.runCommandSilent(`hordes start ${player.username} ${HORDE_DURATION}`);
      } else if (dim === 'minecraft:overworld') {
        server.runCommandSilent(`hordes start ${player.username} ${HORDE_DURATION}`);
      }
    });
  }

  // Every 10 seconds (game time, not accelerated) during horde night, spawn extra pressure in the Nether
  if (timeOfDay >= 13000 && timeOfDay <= 23000 && level.getGameTime() % 200 === 0) {
    server.players.forEach(player => {
      if (player.level.dimension.toString() !== 'minecraft:the_nether') return;

      const x = Math.floor(player.x + (Math.random() * 24 - 12));
      const y = Math.floor(player.y);
      const z = Math.floor(player.z + (Math.random() * 24 - 12));

      const netherMobs = [
        'minecraft:wither_skeleton',
        'minecraft:blaze',
        'minecraft:piglin_brute',
        'born_in_chaos_v1:skeleton_thrasher'
      ];
      const mobId = netherMobs[Math.floor(Math.random() * netherMobs.length)];

      player.level.server.runCommandSilent(
        `execute in minecraft:the_nether run summon ${mobId} ${x} ${y} ${z}`
      );
    });
  }
});

// Buff hostile mobs spawned on Horde Nights, with heavier scaling in the Nether
EntityEvents.spawned(event => {
  const { entity, level } = event;
  if (!entity.isMonster()) return;

  const overworld = level.server.overworld();
  const day = Math.floor(overworld.dayTime() / 24000) + 1;
  const timeOfDay = overworld.dayTime() % 24000;
  const isHordeNight = (day % HORDE_INTERVAL === 0) && (timeOfDay >= 13000 && timeOfDay <= 23000);
  if (!isHordeNight) return;

  if (entity.persistentData.getBoolean('sdtm_horde_buffed')) return;
  entity.persistentData.putBoolean('sdtm_horde_buffed', true);

  const dim = level.dimension.toString();
  if (dim === 'minecraft:the_nether') {
    entity.potionEffects.add('minecraft:strength', 6000, 1, false, false);
    entity.potionEffects.add('minecraft:speed', 6000, 1, false, false);
    entity.potionEffects.add('minecraft:resistance', 6000, 0, false, false);

    const maxHealth = entity.getAttribute('minecraft:generic.max_health');
    if (maxHealth) {
      maxHealth.setBaseValue(maxHealth.getBaseValue() * 1.5);
      entity.setHealth(entity.getMaxHealth());
    }
  } else if (dim === 'twilightforest:twilight_forest') {
    entity.potionEffects.add('minecraft:speed', 6000, 0, false, false);
    entity.potionEffects.add('minecraft:resistance', 6000, 0, false, false);
  }
});
