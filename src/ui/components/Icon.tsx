import ai from '../../assets/icons/ai.svg';
import calendar from '../../assets/icons/calendar.svg';
import check from '../../assets/icons/check.svg';
import edit from '../../assets/icons/edit.svg';
import exercise from '../../assets/icons/exercise.svg';
import install from '../../assets/icons/install.svg';
import mic from '../../assets/icons/mic.svg';
import play from '../../assets/icons/play.svg';
import plus from '../../assets/icons/plus.svg';
import rest from '../../assets/icons/rest.svg';
import stop from '../../assets/icons/stop.svg';
import timer from '../../assets/icons/timer.svg';
import s from './Icon.module.css';

const ICONS = { ai, calendar, check, edit, exercise, install, mic, play, plus, rest, stop, timer };
export type IconName = keyof typeof ICONS;

/**
 * A Floe icon (`src/assets/icons/`) in the current text colour: the SVG file is a mask over `currentColor`, so it
 * follows the theme and stays out of the DOM. 24 px unless the class says otherwise.
 */
export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return <span className={`${s.icon} ${className}`} style={{ '--icon': `url("${ICONS[name]}")` } as React.CSSProperties} aria-hidden="true" />;
}
