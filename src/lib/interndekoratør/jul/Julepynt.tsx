import { useState } from 'react';
import Image from 'next/image';
import Cookies from 'js-cookie';
import { Switch } from '@navikt/ds-react';
import { JULEEFFEKTER_COOKIE_NAME } from './juletid';

import styles from './Julepynt.module.css';

export const useJuleeffekter = (lagretValg: boolean) => {
    const [påslått, setPåslått] = useState(lagretValg);

    const endre = (på: boolean) => {
        setPåslått(på);
        Cookies.set(JULEEFFEKTER_COOKIE_NAME, String(på), { expires: 365, sameSite: 'lax' });
    };

    return [påslått, endre] as const;
};

export const Juleslede = () => (
    <Image
        src="/christmas-season.svg"
        alt=""
        width={245}
        height={44}
        className={styles.slede}
        priority
    />
);

export const JuleeffekterBryter = ({
    påslått,
    onChange,
}: {
    påslått: boolean;
    onChange: (på: boolean) => void;
}) => (
    <Switch
        size="small"
        checked={påslått}
        onChange={(e) => onChange(e.target.checked)}
        className={styles.bryter}
    >
        {'Intens julestemning'}
    </Switch>
);

const ANTALL_PÆRER = 80;

export const Julelys = () => (
    <div className={styles.julelys} aria-hidden>
        {Array.from({ length: ANTALL_PÆRER }, (_, i) => (
            <span key={i} className={styles.lyspunkt}>
                <span className={styles.pære} />
            </span>
        ))}
    </div>
);

type Snøfnugg = {
    venstre: number;
    størrelse: number;
    falltid: number;
    forsinkelse: number;
    svingetid: number;
    opasitet: number;
    erKrystall: boolean;
};

// Faste pseudotilfeldige verdier, slik at server og klient rendrer det samme
const lagSnøfnugg = (antall: number): Snøfnugg[] => {
    let frø = 42;
    const tilfeldig = () => {
        frø = (frø * 16807) % 2147483647;
        return (frø - 1) / 2147483646;
    };

    return Array.from({ length: antall }, (_, i) => {
        const erKrystall = i % 3 === 0;
        return {
            venstre: tilfeldig() * 100,
            størrelse: erKrystall ? 12 + tilfeldig() * 10 : 4 + tilfeldig() * 4,
            falltid: 9 + tilfeldig() * 12,
            forsinkelse: tilfeldig() * 20,
            svingetid: 2 + tilfeldig() * 3,
            opasitet: 0.8 + tilfeldig() * 0.2,
            erKrystall,
        };
    });
};

const SNØFNUGG = lagSnøfnugg(90);

export const Snøfall = () => (
    <div className={styles.snøfall} aria-hidden>
        {SNØFNUGG.map((fnugg, i) => (
            <span
                key={i}
                className={styles.fallbane}
                style={{
                    left: `${fnugg.venstre.toFixed(2)}%`,
                    animationDuration: `${fnugg.falltid.toFixed(2)}s`,
                    animationDelay: `-${fnugg.forsinkelse.toFixed(2)}s`,
                }}
            >
                <span
                    className={fnugg.erKrystall ? styles.krystall : styles.fnugg}
                    style={{
                        width: fnugg.erKrystall ? undefined : `${fnugg.størrelse.toFixed(1)}px`,
                        height: fnugg.erKrystall ? undefined : `${fnugg.størrelse.toFixed(1)}px`,
                        fontSize: fnugg.erKrystall ? `${fnugg.størrelse.toFixed(1)}px` : undefined,
                        opacity: fnugg.opasitet.toFixed(2),
                        animationDuration: `${fnugg.svingetid.toFixed(2)}s`,
                    }}
                >
                    {fnugg.erKrystall ? '\u2744\uFE0E' : null}
                </span>
            </span>
        ))}
    </div>
);
