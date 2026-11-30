import { EB_ADDON_LIST } from '../../shared/index.ts';
import { validationError } from '../../lib/errors.ts';
import { catalogItems } from '../catalog/catalog.service.ts';

/**
 * The add-on covers asked for on an Employee Benefits case (GMC, GPA, GTLI). A name of the
 * Employee Benefits list of the add-on master is spelled as the master spells it; a name the master
 * does not have is the case's own add-on cover, typed for this case, and kept as typed. A master
 * cover switched off is refused, unless the case already had it, so an unrelated edit is not
 * refused.
 */
export async function checkEbAddons(
  names: readonly string[] | undefined,
  previous: readonly string[] | undefined,
): Promise<string[]> {
  const asked = names ?? [];
  if (asked.length === 0) return [];
  const master = (await catalogItems('addons')).filter((item) => item.list === EB_ADDON_LIST);
  const key = (name: string) => name.trim().toLowerCase();
  const kept = new Set((previous ?? []).map(key));
  return asked.map((name, index) => {
    const item = master.find((entry) => key(entry.name) === key(name));
    if (!item) return name.trim();
    if (item.active || kept.has(key(name))) return item.name;
    throw validationError([
      {
        location: 'body',
        path: `addons.${index}`,
        message: `${name} is not an active add-on of the Employee Benefits list`,
      },
    ]);
  });
}
