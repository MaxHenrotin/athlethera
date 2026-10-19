import type { Ref } from 'react';
import chestUrl from '../../assets/chest-wood.webp';
import { collectUrl, todayChests } from '../../game/chests';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from './chunky.module.css';
import s from './CollectLink.module.css';

/**
 * Today's chests, earned out of the most today can give, and the link that hands them to Athlepolis in the same tab.
 * Safe to tap again: it never gives a chest twice. With `hidden`, the count leaves out the chest still flying in, and
 * with `bump` the chest and the count pop once it lands.
 */
export function CollectLink({ hidden = false, bump = false, chestRef }: { hidden?: boolean; bump?: boolean; chestRef?: Ref<HTMLImageElement> }) {
  const { athlepolisUrl } = useApp();
  const state = useSave((x) => x.save);
  const { earned, max } = todayChests(state, useToday());
  const shown = hidden ? earned - 1 : earned;
  return (
    <a className={`${c.btn} ${c.btnQuiet} ${s.link}`} href={collectUrl(athlepolisUrl, earned)}>
      <img key={`chest${shown}`} ref={chestRef} className={`${s.chest} ${bump ? c.bump : ''}`} src={chestUrl} alt="" />
      <span>Chests earned today</span>
      <span key={shown} className={`${s.count} ${bump ? c.bump : ''}`}>{shown}/{max}</span>
    </a>
  );
}
