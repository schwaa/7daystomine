// 7 Days to Mine - 7-Day Horde & Dimension Escalation
const HORDE_INTERVAL = 7;
// Dusk (13000) to dawn (23000)
const HORDE_DURATION = 10000;

LevelEvents.tick(event => {
  const { level, server } = event;
  if (level.dimension.toString() !== 'minecraft:overworld') return;

  const dayTime = level.dayTime();
  const day = Math.floor(dayTime / 24000) + 1;
  const timeOfDay = dayTime % 24000;

  if (day % HORDE_INTERVAL !== 0) return;

  // Dusk warning (tick 12000)
  if (timeOfDay === 12000) {
    server.tell(Text.red(`Day ${day}: Blood Moon rising. The horde is coming tonight.`));
  }

  // Nightfall start (tick 13000)
  if (timeOfDay === 13000) {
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

  // Every 10 seconds during horde night (ticks 13000-23000), spawn extra pressure in the Nether
  if (timeOfDay >= 13000 && timeOfDay <= 23000 && timeOfDay % 200 === 0) {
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
