// 7 Days to Mine - brief protection after respawning so players cannot be killed
// instantly while loading in at spawn.
const RESPAWN_PROTECTION_TICKS = 400; // 20 seconds

PlayerEvents.respawned(event => {
  const player = event.player;
  player.potionEffects.add('minecraft:resistance', RESPAWN_PROTECTION_TICKS, 4, false, false);
  player.potionEffects.add('minecraft:invisibility', RESPAWN_PROTECTION_TICKS, 0, false, false);
  player.tell(Text.gray('Respawn protection active for 20s.'));
});
