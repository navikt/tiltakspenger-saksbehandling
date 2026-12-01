import { Badge, BodyShort, HStack } from '@navikt/ds-react';
import { BenkAntallKlar, BenkBehandlingsstatus } from '../typer/felles';
import { benkBehandlingsstatusColor } from '../utils/benkTekster';

import style from './BenkAntallKlar.module.css';

// Aksel viser tall over maxCount som «99+», men vi vil alltid vise det faktiske antallet.
const MAKS_ANTALL = Number.MAX_SAFE_INTEGER;

// Samme farger som statustaggene på benken, slik at de klare radene kjennes igjen i tabellen.
const KLAR_TIL_BEHANDLING_FARGE =
    benkBehandlingsstatusColor[BenkBehandlingsstatus.KLAR_TIL_BEHANDLING];
const KLAR_TIL_BESLUTNING_FARGE =
    benkBehandlingsstatusColor[BenkBehandlingsstatus.KLAR_TIL_BESLUTNING];

/**
 * Fanetittelen med badger for totalt antall, antall klare til behandling og antall klare til beslutning.
 * Totalt vises alltid, mens de klare badgene bare vises når antallet er større enn 0.
 * De klare badgene står oppe i hjørnet av fanen, etter totalt.
 * De klare badgene har samme farger som i [BenkKlarOppsummering], slik at de kjennes igjen.
 * Badgene er dekorative, siden fanens tilgjengelige navn kommer fra [benkFaneAriaLabel].
 */
export const BenkFaneLabel = ({
    tekst,
    totalt,
    klar,
}: {
    tekst: string;
    totalt: number;
    klar: BenkAntallKlar;
}) => (
    <HStack as={'span'} gap={'space-6'} align={'center'} wrap={false} className={style.faneLabel}>
        {tekst}
        <Badge
            data-color={'neutral'}
            className={style.totalt}
            count={totalt}
            maxCount={MAKS_ANTALL}
            title={'Totalt'}
            aria-hidden
        />
        {(klar.klarTilBehandling > 0 || klar.klarTilBeslutning > 0) && (
            <HStack as={'span'} gap={'space-2'} wrap={false} className={style.hjorne}>
                {klar.klarTilBehandling > 0 && (
                    <Badge
                        data-color={KLAR_TIL_BEHANDLING_FARGE}
                        className={style.statusfarge}
                        count={klar.klarTilBehandling}
                        maxCount={MAKS_ANTALL}
                        title={'Klar til behandling'}
                        aria-hidden
                    />
                )}
                {klar.klarTilBeslutning > 0 && (
                    <Badge
                        data-color={KLAR_TIL_BESLUTNING_FARGE}
                        className={style.statusfarge}
                        count={klar.klarTilBeslutning}
                        maxCount={MAKS_ANTALL}
                        title={'Klar til beslutning'}
                        aria-hidden
                    />
                )}
            </HStack>
        )}
    </HStack>
);

export const benkFaneAriaLabel = (tekst: string, totalt: number, klar: BenkAntallKlar) =>
    `${tekst}, ${totalt} totalt, ${klar.klarTilBehandling} ${klarTekst(klar.klarTilBehandling)} til behandling, ${klar.klarTilBeslutning} ${klarTekst(klar.klarTilBeslutning)} til beslutning`;

/** Kompakt oppsummering av totalt antall og de klare radene i den aktive fanen, på én linje. */
export const BenkKlarOppsummering = ({
    totalt,
    klar,
}: {
    totalt: number;
    klar: BenkAntallKlar;
}) => (
    <HStack gap={'space-16'} align={'center'} wrap={false} className={style.oppsummering}>
        <BodyShort as={'span'} size={'small'} className={style.oppsummeringsledd}>
            <Badge
                data-color={'neutral'}
                className={style.totalt}
                count={totalt}
                maxCount={MAKS_ANTALL}
            />{' '}
            {'totalt'}
        </BodyShort>
        <BodyShort as={'span'} size={'small'} className={style.oppsummeringsledd}>
            <Badge
                data-color={KLAR_TIL_BEHANDLING_FARGE}
                className={style.statusfarge}
                count={klar.klarTilBehandling}
                maxCount={MAKS_ANTALL}
            />{' '}
            {`${klarTekst(klar.klarTilBehandling)} til behandling`}
        </BodyShort>
        <BodyShort as={'span'} size={'small'} className={style.oppsummeringsledd}>
            <Badge
                data-color={KLAR_TIL_BESLUTNING_FARGE}
                className={style.statusfarge}
                count={klar.klarTilBeslutning}
                maxCount={MAKS_ANTALL}
            />{' '}
            {`${klarTekst(klar.klarTilBeslutning)} til beslutning`}
        </BodyShort>
    </HStack>
);

const klarTekst = (antall: number) => (antall === 1 ? 'klar' : 'klare');
