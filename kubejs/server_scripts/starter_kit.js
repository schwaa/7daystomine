// 7 Days to Mine - First-Join Starter Kit & Survival Briefing
PlayerEvents.loggedIn(event => {
  const { player } = event;
  const data = player.persistentData;

  if (data.getBoolean('receivedStarterKit')) return;
  data.putBoolean('receivedStarterKit', true);

  player.give(Item.of('minecraft:stone_sword'));
  player.give(Item.of('minecraft:stone_axe'));
  player.give(Item.of('minecraft:cooked_beef', 8));
  player.give(Item.of('minecraft:torch', 16));
  player.give(Item.of('firstaid:bandage', 4));
  player.give(Item.of('firstaid:plaster', 8));
  player.give(Item.of('sophisticatedbackpacks:backpack'));

  player.tell(Text.gold('[7 Days to Mine] Every 7th night brings a Blood Moon horde. Zombies will dig through weak walls.'));
  player.tell(Text.gray('Fortify your base, loot ruined cities, and avoid the Nether on Day 7.'));
});
