import { CSSProperties, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Cookies from 'js-cookie';
import { Switch } from '@navikt/ds-react';
import { JULEEFFEKTER_COOKIE_NAME } from './juletid';
import { useAnimasjon } from './useAnimasjon';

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

const ANTALL_LEDD = 80;
const PÆREFARGER = ['rød', 'gul', 'grønn', 'blå'] as const;
const BLINKETID = 1.8;

/*
 * Pærene er gruppert per farge, og hver rekke blinker som én helhet. Da animeres bare fire lag,
 * i stedet for ett lag per pære.
 */
export const Julelys = () => {
    const rekker = useRef<HTMLSpanElement[]>([]);

    useAnimasjon((sekunder) => {
        rekker.current.forEach((rekke, i) => {
            // Hver pære blinker under én gang i sekundet, godt under grensen for blinking i WCAG 2.3.1
            const fase = sekunder / BLINKETID + i / PÆREFARGER.length;
            rekke.style.opacity = (0.65 + 0.35 * Math.cos(2 * Math.PI * fase)).toFixed(3);
        });
    });

    return (
        <div className={styles.julelys} aria-hidden>
            {Array.from({ length: ANTALL_LEDD }, (_, i) => (
                <span key={i} className={styles.ledd} />
            ))}
            {PÆREFARGER.map((farge, i) => (
                <span
                    key={farge}
                    ref={(rekke) => {
                        if (rekke) {
                            rekker.current[i] = rekke;
                        }
                    }}
                    className={`${styles.pærerekke} ${styles[farge]}`}
                >
                    {Array.from({ length: ANTALL_LEDD / PÆREFARGER.length }, (_, j) => (
                        <span key={j} className={styles.pære} />
                    ))}
                </span>
            ))}
        </div>
    );
};

type Snølag = {
    /** Størrelsen på flisen som gjentas over hele skjermen. Store fliser gjør gjentakelsen mindre synlig */
    bredde: number;
    høyde: number;
    prikker: number;
    krystaller: number;
    prikkradius: [number, number];
    krystallstørrelse: [number, number];
    /** Piksler per sekund */
    fart: number;
    /** Sekunder per sving fra den ene siden til den andre */
    svingetid: number;
};

// Lagene bak faller saktere og har mindre fnugg, slik at det ser ut som dybde
const SNØLAG: Snølag[] = [
    {
        bredde: 760,
        høyde: 560,
        prikker: 13,
        krystaller: 0,
        prikkradius: [1.5, 2.5],
        krystallstørrelse: [0, 0],
        fart: 35,
        svingetid: 5,
    },
    {
        bredde: 900,
        høyde: 660,
        prikker: 10,
        krystaller: 4,
        prikkradius: [2.5, 3.5],
        krystallstørrelse: [12, 15],
        fart: 58,
        svingetid: 4,
    },
    {
        bredde: 1100,
        høyde: 780,
        prikker: 4,
        krystaller: 6,
        prikkradius: [3.5, 4.5],
        krystallstørrelse: [18, 22],
        fart: 80,
        svingetid: 3,
    },
];

type Snøfnugg = {
    x: number;
    y: number;
    erKrystall: boolean;
    størrelse: number;
    rotasjon: number;
    opasitet: number;
};

// Faste pseudotilfeldige verdier, slik at server og klient rendrer det samme
const lagFlis = (lag: Snølag, frø: number): Snøfnugg[] => {
    const tilfeldig = () => {
        frø = (frø * 16807) % 2147483647;
        return (frø - 1) / 2147483646;
    };
    const mellom = ([fra, til]: [number, number]) => fra + tilfeldig() * (til - fra);

    // Ett fnugg per rute i et rutenett, plassert tilfeldig i ruten, slik at fnuggene spres jevnt
    const antall = lag.prikker + lag.krystaller;
    const kolonner = Math.ceil(Math.sqrt((antall * lag.bredde) / lag.høyde));
    const rader = Math.ceil(antall / kolonner);
    const ruter = Array.from({ length: kolonner * rader }, (_, i) => ({ i, nøkkel: tilfeldig() }))
        .sort((a, b) => a.nøkkel - b.nøkkel)
        .slice(0, antall);

    return ruter.map(({ i }, n) => {
        const erKrystall = n < lag.krystaller;
        return {
            x: (((i % kolonner) + 0.1 + tilfeldig() * 0.8) / kolonner) * lag.bredde,
            y: ((Math.floor(i / kolonner) + 0.1 + tilfeldig() * 0.8) / rader) * lag.høyde,
            erKrystall,
            størrelse: erKrystall ? mellom(lag.krystallstørrelse) : mellom(lag.prikkradius),
            rotasjon: tilfeldig() * 60,
            opasitet: 0.8 + tilfeldig() * 0.2,
        };
    });
};

const FLISER = SNØLAG.map((lag, i) => lagFlis(lag, 42 + i * 1000));

const KANT = 'rgb(40 80 130 / 55%)';
const KRYSTALL =
    'M0 -10V10M-8.66 -5L8.66 5M-8.66 5L8.66 -5' +
    'M-3 -9L0 -6L3 -9M-3 9L0 6L3 9M-9.3 -1.9L-5.2 -3L-6.3 -7.1M9.3 1.9L5.2 3L6.3 7.1' +
    'M-9.3 1.9L-5.2 3L-6.3 7.1M9.3 -1.9L5.2 -3L6.3 -7.1';

/** Hvor langt fnuggene svinger til hver side, i piksler */
const SVING = 16;

const f = (tall: number) => Number(tall.toFixed(1));

/*
 * Hvert lag er én SVG der fnuggene gjentas med et mønster. Laget rastreres én gang og flyttes
 * deretter bare med transform, som nettleseren kan gjøre uten å tegne på nytt. Det er langt
 * billigere enn å animere hvert fnugg for seg.
 */
export const Snøfall = () => {
    const id = useId();
    const lag = useRef<SVGSVGElement[]>([]);

    useAnimasjon((sekunder) => {
        lag.current.forEach((element, i) => {
            const { høyde, fart, svingetid } = SNØLAG[i];
            const y = (sekunder * fart) % høyde;
            const x = SVING * Math.sin((Math.PI * sekunder) / svingetid);
            // Hele piksler, slik at laget kan flyttes uten å interpoleres
            element.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
        });
    });

    return (
        <div className={styles.snøfall} aria-hidden>
            {SNØLAG.map((snølag, i) => (
                <svg
                    key={i}
                    ref={(element) => {
                        if (element) {
                            lag.current[i] = element;
                        }
                    }}
                    className={styles.snølag}
                    style={{ '--flishøyde': `${snølag.høyde}px` } as CSSProperties}
                >
                    <defs>
                        <pattern
                            id={`${id}-${i}`}
                            width={snølag.bredde}
                            height={snølag.høyde}
                            patternUnits="userSpaceOnUse"
                        >
                            {FLISER[i].map((fnugg, n) =>
                                fnugg.erKrystall ? (
                                    <g
                                        key={n}
                                        transform={`translate(${f(fnugg.x)} ${f(fnugg.y)}) rotate(${f(fnugg.rotasjon)}) scale(${f(fnugg.størrelse / 20)})`}
                                        opacity={f(fnugg.opasitet)}
                                        fill="none"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d={KRYSTALL} stroke={KANT} strokeWidth={3.6} />
                                        <path d={KRYSTALL} stroke="#fff" strokeWidth={2.2} />
                                    </g>
                                ) : (
                                    <circle
                                        key={n}
                                        cx={f(fnugg.x)}
                                        cy={f(fnugg.y)}
                                        r={f(fnugg.størrelse)}
                                        opacity={f(fnugg.opasitet)}
                                        fill="#fff"
                                        stroke={KANT}
                                        strokeWidth={0.8}
                                    />
                                ),
                            )}
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill={`url(#${id}-${i})`} />
                </svg>
            ))}
        </div>
    );
};
