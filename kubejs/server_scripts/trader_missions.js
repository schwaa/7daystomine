// 7 Days to Mine - Trader Missions (Supply Crate Retrieval & Mob Bounties)
// Triggered by Easy NPC dialog commands:
//   /mission supply <player>
//   /mission bounty <player>
//   /mission turnin <player>

// Weighted reward pool (item IDs verified against the installed 1.20.1 jars)
const REWARD_POOL = [
  { id: 'minecraft:emerald', count: 8, weight: 20 },
  { id: 'minecraft:diamond', count: 2, weight: 10 },
  { id: 'minecraft:golden_apple', count: 1, weight: 8 },
  { id: 'firstaid:bandage', count: 4, weight: 14 },
  { id: 'firstaid:plaster', count: 4, weight: 14 },
  { id: 'firstaid:morphine', count: 2, weight: 8 },
  { id: 'mekanism:ingot_steel', count: 4, weight: 10 },
  { id: 'mekanism:basic_control_circuit', count: 2, weight: 7 },
  { id: 'securitycraft:universal_block_reinforcer_lvl1', count: 1, weight: 4 },
  { id: 'sophisticatedbackpacks:upgrade_base', count: 1, weight: 4 },
  { id: 'sophisticatedbackpacks:iron_backpack', count: 1, weight: 2 },
  { id: 'waystones:warp_scroll', count: 1, weight: 5 }
];

function rollReward(player) {
  let total = 0;
  REWARD_POOL.forEach(r => { total += r.weight; });
  let roll = Math.random() * total;
  for (const r of REWARD_POOL) {
    roll -= r.weight;
    if (roll < 0) {
      player.give(Item.of(r.id, r.count));
      player.tell(Text.gray(`[Trader] Bonus: ${r.count}x ${r.id}`));
      return;
    }
  }
}

const BOUNTY_TARGETS = [
  { id: 'minecraft:zombie', name: 'Zombies', count: 10 },
  { id: 'minecraft:skeleton', name: 'Skeletons', count: 8 },
  { id: 'born_in_chaos_v1:skeleton_thrasher', name: 'Skeleton Thrashers', count: 3 },
  { id: 'mutantmonsters:mutant_zombie', name: 'Mutant Zombie', count: 1 }
];

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event;

  event.register(
    Commands.literal('mission')
      .requires(src => src.hasPermission(2))

      // 1. Supply Crate Mission: pick coords 150-350 blocks away, spawn crate when player approaches
      .then(Commands.literal('supply')
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(ctx => {
            const player = Arguments.PLAYER.getResult(ctx, 'player');
            const data = player.persistentData;

            if (data.getBoolean('activeSupply')) {
              player.tell(Text.yellow('You already have an active supply mission.'));
              return 0;
            }

            const angle = Math.random() * Math.PI * 2;
            const dist = 150 + Math.floor(Math.random() * 200);
            const tx = Math.floor(player.x + Math.cos(angle) * dist);
            const tz = Math.floor(player.z + Math.sin(angle) * dist);

            data.putBoolean('activeSupply', true);
            data.putBoolean('supplySpawned', false);
            data.putInt('supplyX', tx);
            data.putInt('supplyZ', tz);

            player.tell(Text.gold(`[Trader Mission] Retrieve the Supply Satchel at X: ${tx}, Z: ${tz}. Expect hostiles.`));
            return 1;
          })
        )
      )

      // 2. Bounty Mission: kill target mobs
      .then(Commands.literal('bounty')
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(ctx => {
            const player = Arguments.PLAYER.getResult(ctx, 'player');
            const data = player.persistentData;

            if (data.getBoolean('activeBounty')) {
              player.tell(Text.yellow('You already have an active bounty.'));
              return 0;
            }

            const pick = BOUNTY_TARGETS[Math.floor(Math.random() * BOUNTY_TARGETS.length)];
            data.putBoolean('activeBounty', true);
            data.putString('bountyMob', pick.id);
            data.putString('bountyName', pick.name);
            data.putInt('bountyGoal', pick.count);
            data.putInt('bountyProgress', 0);

            player.tell(Text.gold(`[Trader Bounty] Eliminate ${pick.count} ${pick.name}, then return to the Trader.`));
            return 1;
          })
        )
      )

      // 3. Turn-in command for Easy NPC dialog
      .then(Commands.literal('turnin')
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(ctx => {
            const player = Arguments.PLAYER.getResult(ctx, 'player');
            const data = player.persistentData;
            let rewarded = false;

            // Check Supply Satchel turn-in
            if (data.getBoolean('activeSupply')) {
              let satchelFound = false;
              for (const item of player.inventory.allItems) {
                if (item.nbt && item.nbt.getBoolean('TraderSatchel')) {
                  item.shrink(1);
                  satchelFound = true;
                  break;
                }
              }
              if (satchelFound) {
                data.putBoolean('activeSupply', false);
                data.putBoolean('supplySpawned', false);
                player.give(Item.of('minecraft:emerald', 16));
                rollReward(player);
                rollReward(player);
                player.tell(Text.green('[Trader] Supply Satchel received! Here is your payout.'));
                rewarded = true;
              }
            }

            // Check Bounty turn-in
            if (data.getBoolean('activeBounty') && data.getInt('bountyProgress') >= data.getInt('bountyGoal')) {
              data.putBoolean('activeBounty', false);
              player.give(Item.of('minecraft:emerald', 12));
              rollReward(player);
              player.tell(Text.green('[Trader] Bounty confirmed! Here is your reward.'));
              rewarded = true;
            }

            if (!rewarded) {
              player.tell(Text.red('[Trader] You have no completed missions to turn in.'));
              return 0;
            }
            return 1;
          })
        )
      )

      // 4. Abandon any stuck mission
      .then(Commands.literal('abandon')
        .then(Commands.argument('player', Arguments.PLAYER.create(event))
          .executes(ctx => {
            const player = Arguments.PLAYER.getResult(ctx, 'player');
            const data = player.persistentData;
            data.putBoolean('activeSupply', false);
            data.putBoolean('supplySpawned', false);
            data.putBoolean('activeBounty', false);
            player.tell(Text.gray('[Trader] Your missions have been abandoned.'));
            return 1;
          })
        )
      )
  );
});

// Spawn supply crate + guards when player approaches target coordinates (checked every 2 seconds)
PlayerEvents.tick(event => {
  const { player, level } = event;
  if (player.age % 40 !== 0) return;

  const data = player.persistentData;
  if (!data.getBoolean('activeSupply') || data.getBoolean('supplySpawned')) return;

  const tx = data.getInt('supplyX');
  const tz = data.getInt('supplyZ');
  const dx = player.x - tx;
  const dz = player.z - tz;

  if ((dx * dx + dz * dz) <= 48 * 48) {
    const surfaceY = level.getHeight('motion_blocking_no_leaves', tx, tz);
    const server = level.server;

    // Mark spawned first so a script error can never re-run this and stack chests
    data.putBoolean('supplySpawned', true);

    // Place supply chest with the Trader Supply Satchel + bonus loot
    const block = level.getBlock(tx, surfaceY, tz);
    block.set('minecraft:chest');
    block.inventory.insertItem(Item.of('minecraft:chest', { TraderSatchel: true, display: { Name: '{"text":"Trader Supply Satchel","color":"gold"}' } }), false);
    block.inventory.insertItem(Item.of('minecraft:cooked_beef', 8), false);
    block.inventory.insertItem(Item.of('minecraft:iron_ingot', 6), false);

    // Spawn 4 guard zombies around the crate
    for (let i = 0; i < 4; i++) {
      const gx = tx + (i % 2 === 0 ? 3 : -3);
      const gz = tz + (i < 2 ? 3 : -3);
      server.runCommandSilent(`summon minecraft:zombie ${gx} ${surfaceY} ${gz}`);
    }

    player.tell(Text.yellow(`[Trader Mission] Supply crate spotted at X: ${tx}, Y: ${surfaceY}, Z: ${tz}!`));
  }
});

// Track bounty kills
EntityEvents.death(event => {
  const killer = event.source.player;
  if (!killer) return;

  const data = killer.persistentData;
  if (!data.getBoolean('activeBounty')) return;
  if (data.getInt('bountyProgress') >= data.getInt('bountyGoal')) return;

  if (event.entity.type === data.getString('bountyMob')) {
    const progress = data.getInt('bountyProgress') + 1;
    const goal = data.getInt('bountyGoal');
    data.putInt('bountyProgress', progress);

    if (progress <= goal) {
      killer.tell(Text.aqua(`[Bounty] ${data.getString('bountyName')}: ${progress}/${goal}`));
    }
    if (progress === goal) {
      killer.tell(Text.green('[Bounty Complete] Return to the Trader to claim your reward.'));
    }
  }
});
