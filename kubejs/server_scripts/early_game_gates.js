// 7 Days to Mine - early-game gates
// Enhanced AI "miner" zombies dig with the tool in their offhand (config: Tool requirement = ANY_TOOL).
// Until Day 8 (after the first Horde Night) strip that tool and clear the miner flag so nothing mines.
const MINER_GATE_LAST_DAY = 7;
const DIGGING_TOOL = /_(pickaxe|axe|shovel|hoe)$/;

EntityEvents.spawned(event => {
  const { entity } = event;
  const server = event.level.server;
  if (!entity.living || entity.player) return;

  const day = Math.floor(server.overworld().dayTime() / 24000) + 1;
  if (day > MINER_GATE_LAST_DAY) return;

  // Enhanced AI equips its stone pickaxe and sets its miner flag in its own
  // EntityJoinLevelEvent handler, which may run after this one, so clear on the next tick.
  server.scheduleInTicks(1, () => {
    if (!entity.isAlive()) return;

    let stripped = false;
    if (DIGGING_TOOL.test(String(entity.offHandItem.id))) {
      entity.setOffHandItem(Item.empty);
      stripped = true;
    }
    if (DIGGING_TOOL.test(String(entity.mainHandItem.id))) {
      entity.setMainHandItem(Item.empty);
      stripped = true;
    }

    // Enhanced AI stores the flag as enhancedai:miner in the entity's persistent data.
    // Write false instead of removing it, otherwise the mob would re-roll miner status on reload.
    const eai = entity.persistentData.getCompound('enhancedai');
    if (stripped || eai.getBoolean('miner')) {
      eai.putBoolean('miner', false);
      entity.persistentData.put('enhancedai', eai);
    }
  });
});
