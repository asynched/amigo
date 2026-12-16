export type ShopItemState = 'affordable' | 'unaffordable' | 'owned' | 'locked';

export interface ShopSortable {
  id: string;
  name: string;
  price: number;
  unlockLevel: number;
}

export interface ShopSortOptions {
  level: number;
  coins: number;
  ownedIds: readonly string[];
  hideOwned?: boolean;
}

export function getShopItemState(
  item: Pick<ShopSortable, 'id' | 'price' | 'unlockLevel'>,
  level: number,
  coins: number,
  ownedIds: readonly string[] | ReadonlySet<string>
): ShopItemState {
  const isOwned = Array.isArray(ownedIds)
    ? ownedIds.includes(item.id)
    : (ownedIds as ReadonlySet<string>).has(item.id);
  if (isOwned) return 'owned';
  if (level < item.unlockLevel) return 'locked';
  return coins >= item.price ? 'affordable' : 'unaffordable';
}

const STATE_BUCKET: Record<ShopItemState, number> = {
  affordable: 0,
  unaffordable: 1,
  owned: 2,
  locked: 3
};

export function sortShopItems<T extends ShopSortable>(
  items: readonly T[],
  opts: ShopSortOptions
): T[] {
  const ownedSet = new Set(opts.ownedIds);
  const filtered = opts.hideOwned ? items.filter((item) => !ownedSet.has(item.id)) : [...items];

  return filtered.sort((a, b) => {
    const stateA = getShopItemState(a, opts.level, opts.coins, ownedSet);
    const stateB = getShopItemState(b, opts.level, opts.coins, ownedSet);
    const bucketDiff = STATE_BUCKET[stateA] - STATE_BUCKET[stateB];
    if (bucketDiff !== 0) return bucketDiff;

    const levelDiff = a.unlockLevel - b.unlockLevel;
    if (levelDiff !== 0) return levelDiff;

    const priceDiff = a.price - b.price;
    if (priceDiff !== 0) return priceDiff;

    return a.name.localeCompare(b.name, 'pt-BR');
  });
}
