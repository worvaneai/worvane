const HUBS = [[19.605, 50.922, 7.308], [11.141, 57.031, 12.074], [54.163, 46.902, 3.857], [56.612, 46.612, 5.049], [63.301, 45.136, 6.773], [74.974, 44.076, 9.135], [90.13, 41.849, 12.287]];
/** The turbines' blades, placed on a crop of the scene. The whole scene is 2880 by 2000. `on` is rl for wide screens, rp for phones. */
export const Blades = ({ at: [x, y, w, h], on, day }) => HUBS.map(([a, b, c], i) => { const l = (a * 28.8 - x) / w; return l < -.05 || l > 1.05 ? null : <span key={i} className={'rt ' + on} style={{ left: l * 100 + '%', top: ((b * 20 - y) / h) * 100 + '%', width: ((c * 28.8) / w) * 100 + '%' }}><img src={day ? '/a/rotor-day.svg' : '/a/rotor-night.svg'} alt="" style={{ animationDelay: `-${i * 2.3}s`, animationDuration: 12 + (i % 3) * 2 + 's' }} /></span>; });

/** The valley at night. It fills its parent; --t, --b and --w move and size it. */
export const Scene = ({ style }) => <div className="scn" style={style} aria-hidden="true"><div><Blades at={[0, 0, 2880, 1760]} on="rl" /><Blades at={[1180, 120, 1460, 1640]} on="rp" /></div></div>;
