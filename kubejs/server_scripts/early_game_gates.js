// 7 Days to Mine - early-game gates
// Until Day 8 (after the first Horde Night), disable Enhanced AI's miner ability
// and remove digging tools and tagged pickaxes from both hands.
const MINER_GATE_LAST_DAY = 7;
const PICKAXE_TAGS = ['minecraft:pickaxes', 'forge:tools/pickaxes'];

const MobClass = Java.loadClass('net.minecraft.world.entity.Mob');
const DiggerItem = Java.loadClass('net.minecraft.world.item.DiggerItem');
const MinerMobs = Java.loadClass('insane96mcp.enhancedai.modules.mobs.miner.MinerMobs');

const isDiggingTool = stack => !stack.empty &&
  (stack.getItem() instanceof DiggerItem || PICKAXE_TAGS.some(tag => stack.hasTag(tag)));

EntityEvents.spawned(event => {
  const { entity } = event;
  if (!(entity instanceof MobClass)) return;

  const server = event.level.server;
  const day = Math.floor(server.overworld().dayTime() / 24000) + 1;
  if (day > MINER_GATE_LAST_DAY) return;

  // Enhanced AI equips its stone pickaxe and rolls the miner flag in its own
  // EntityJoinLevelEvent handler, which may run after this one, so act on the next tick.
  server.scheduleInTicks(1, () => {
    if (!entity.isAlive()) return;

    // EAIData.apply writes enhancedai:miner and runs the change callback that removes the
    // dig goal. Writing the NBT directly would leave the goal attached. Writing false (rather
    // than deleting the flag) also stops the mob re-rolling miner status when it reloads.
    if (MinerMobs.MINER.get(entity) == true) {
      MinerMobs.MINER.apply(entity, false);
    }

    if (isDiggingTool(entity.offHandItem)) entity.setOffHandItem(Item.empty);
    if (isDiggingTool(entity.mainHandItem)) entity.setMainHandItem(Item.empty);
  });
});
