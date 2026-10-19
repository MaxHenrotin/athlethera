import { useId } from 'react';
import gold from '../../assets/brand/balls/gold.svg';
import fishArt from '../../assets/brand/fish.svg';
import iceBlock from '../../assets/brand/ice-block.svg';
import ballMark from '../../assets/brand/floe-ball.svg';
import scarf from '../../assets/mascot/costumes/scarf-thumb.svg';
import { FREEZE_PRICE, MAX_FREEZES } from '../../game/freeze';
import { useApp, useSave } from '../../state/StoreProvider';
import c from './chunky.module.css';
import soon from './ComingSoon.module.css';
import s from './Shop.module.css';
import sheet from './Sheet.module.css';

/**
 * What fish buy: ice blocks now (2 at most), seal costumes and custom balls soon. A player on their own will also find
 * Floe Plus here, the subscription (soon); a patient's practice pays for Floe, so they never see it.
 */
export function Shop({ onClose }: { onClose: () => void }) {
  const id = useId();
  const { save } = useApp();
  const { fish, freezes, mode } = useSave((x) => x.save);
  const canBuy = freezes < MAX_FREEZES && fish >= FREEZE_PRICE;
  return (
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`${sheet.sheet} ${soon.soon}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <h2 id={id} className={soon.title}>Shop</h2>
        <p className={s.balance}><img src={fishArt} alt="" />{fish} fish</p>
        <ul className={soon.items}>
          <li>
            <img className={soon.thumb} src={iceBlock} alt="" />
            <span className={soon.label}>
              Ice block
              <span className={s.detail}>Covers a missed day, so your streak holds.</span>
              <span className={s.detail}>{freezes} of {MAX_FREEZES}</span>
            </span>
            <button className={`${c.btn} ${c.btnSmall} ${c.btnReward}`} aria-label={`Buy an ice block for ${FREEZE_PRICE} fish`} disabled={!canBuy}
              onClick={() => void save.getState().buyFreeze()}>
              <img className={s.price} src={fishArt} alt="" />{FREEZE_PRICE}
            </button>
          </li>
          <li><img className={soon.thumb} src={scarf} alt="" /><span className={soon.label}>Seal costumes</span><span className={soon.tag}>Soon</span></li>
          <li><img className={soon.thumb} src={gold} alt="" /><span className={soon.label}>Custom balls</span><span className={soon.tag}>Soon</span></li>
          {mode === 'solo' && (
            <li>
              <img className={soon.thumb} src={ballMark} alt="" />
              <span className={soon.label}>Floe Plus<span className={s.detail}>The AI coach, every costume, no limits.</span></span>
              <span className={soon.tag}>Soon</span>
            </li>
          )}
        </ul>
        <button className={`${c.btn} ${c.btnQuiet}`} autoFocus onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
