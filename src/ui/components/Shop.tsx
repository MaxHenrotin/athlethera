import { useId } from 'react';
import gold from '../../assets/brand/balls/gold.svg';
import fishArt from '../../assets/brand/fish.svg';
import iceBlock from '../../assets/brand/ice-block.svg';
import ballMark from '../../assets/brand/floe-ball.svg';
import { COSTUME_PRICES, COSTUMES } from '../../game/costumes';
import { FREEZE_PRICE, MAX_FREEZES } from '../../game/freeze';
import type { Costume } from '../../game/state';
import { useApp, useSave } from '../../state/StoreProvider';
import c from './chunky.module.css';
import soon from './ComingSoon.module.css';
import s from './Shop.module.css';
import { costumeUrl } from './Seal';
import sheet from './Sheet.module.css';

const NAMES: Record<Costume, string> = { scarf: 'Scarf', 'bow-tie': 'Bow tie', sweatband: 'Sweatband', 'swim-cap': 'Swim cap', goggles: 'Goggles', medal: 'Medal' };

/**
 * What fish buy: ice blocks (2 at most) and costumes for the seal, each bought once and worn at once; custom balls soon. A player on their own will also find
 * Floe Plus here, the subscription (soon); a patient's practice pays for Floe, so they never see it.
 */
export function Shop({ onClose }: { onClose: () => void }) {
  const id = useId();
  const { save } = useApp();
  const { fish, freezes, mode, costumes, costume: worn } = useSave((x) => x.save);
  const canBuy = freezes < MAX_FREEZES && fish >= FREEZE_PRICE;
  return (
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      {/* Focus starts on the sheet itself, so a long shop opens at its top. */}
      <div className={`${sheet.sheet} ${soon.soon}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} autoFocus>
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
        </ul>
        <h3 className={s.heading}>Seal costumes</h3>
        <ul className={s.costumes} aria-label="Seal costumes">
          {COSTUMES.map((k) => {
            const price = COSTUME_PRICES[k];
            return (
              <li key={k} className={worn === k ? s.worn : undefined}>
                <img className={s.costume} src={costumeUrl(k, true)} alt="" />
                <span className={s.name}>{NAMES[k]}</span>
                {!costumes.includes(k) ? (
                  <button className={`${c.btn} ${c.btnSmall} ${c.btnReward} ${s.buy}`} aria-label={`Buy the ${NAMES[k].toLowerCase()} for ${price} fish`}
                    disabled={fish < price} onClick={() => void save.getState().buyCostume(k)}>
                    <img className={s.price} src={fishArt} alt="" />{price}
                  </button>
                ) : (
                  <button className={`${c.btn} ${c.btnSmall} ${c.btnQuiet} ${s.buy}`} aria-label={`${worn === k ? 'Take off' : 'Wear'} the ${NAMES[k].toLowerCase()}`}
                    onClick={() => void save.getState().wearCostume(worn === k ? null : k)}>
                    {worn === k ? 'Take off' : 'Wear'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <ul className={soon.items}>
          <li><img className={soon.thumb} src={gold} alt="" /><span className={soon.label}>Custom balls</span><span className={soon.tag}>Soon</span></li>
          {mode === 'solo' && (
            <li>
              <img className={soon.thumb} src={ballMark} alt="" />
              <span className={soon.label}>Floe Plus<span className={s.detail}>The AI coach, every costume, no limits.</span></span>
              <span className={soon.tag}>Soon</span>
            </li>
          )}
        </ul>
        <button className={`${c.btn} ${c.btnQuiet}`} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
