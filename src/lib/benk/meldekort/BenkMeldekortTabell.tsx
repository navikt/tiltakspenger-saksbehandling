import { HStack, Tag } from '@navikt/ds-react';
import {
    BenkMeldekort,
    BenkMeldekortInnsendingstype,
    BenkMeldekortKolonne,
    BenkMeldekortMedTilgang,
} from '../typer/meldekort';
import { BenkBehandlingstype } from '../typer/felles';
import { BenkTab } from '../typer/tabs';
import {
    benkMeldekortInnsendingstypeColor,
    benkMeldekortInnsendingstypeTekst,
    benkMeldekortTypeColor,
    benkMeldekortTypeTekst,
} from '../utils/benkTekster';
import { InternLenkeKnapp } from '~/lib/_felles/intern-lenke/InternLenkeKnapp';
import { meldekortbehandlingUrl, personoversiktUrl } from '~/utils/urls';
import { hentVerdi } from '~/utils/sladdetVerdi';
import { BenkBehandlingMeny } from '../felles/BenkBehandlingMeny';
import { BenkFaneTabellProps, BenkTabell } from '../felles/tabell/BenkTabell';
import { BenkKolonne } from '../felles/tabell/BenkKolonne';
import style from './BenkMeldekortTabell.module.css';
import { benkKolonner } from '../felles/tabell/benkKolonner';
import { BenkTabellCelle } from '../felles/tabell/BenkTabellCelle';
import { BenkStartMeldekortbehandlinger } from './start-flere/BenkStartMeldekortbehandlinger';
import { BenkStartMeldekortbehandlingCheckbox } from './start-flere/BenkStartMeldekortbehandlingCheckbox';
import {
    StartMeldekortbehandlingerProvider,
    useStartMeldekortbehandlinger,
} from './start-flere/StartMeldekortbehandlingerContext';
import { BenkTildelFlere } from '../felles/tildel-flere/BenkTildelFlere';
import { BenkTildelCheckbox } from '../felles/tildel-flere/BenkTildelCheckbox';
import { useBenkVisning } from '../felles/filter/BenkVisningContext';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';

/** Ubehandlede meldekort er ikke behandlinger, og tildeles derfor ikke noen */
const erMeldekortbehandling = (behandling: BenkMeldekort) =>
    behandling.type === BenkBehandlingstype.MELDEKORTBEHANDLING;

const kolonner: BenkKolonne<BenkMeldekort, BenkMeldekortKolonne>[] = [
    benkKolonner.fnr,
    {
        id: 'kategori',
        tittel: 'Kategori',
        sortKey: BenkMeldekortKolonne.type,
        celle: (behandling) => <Kategori behandling={behandling} />,
    },
    {
        id: 'type',
        tittel: 'Type',
        sortKey: BenkMeldekortKolonne.innsendingstype,
        celle: (behandling) => <Innsendingstyper behandling={behandling} />,
    },
    benkKolonner.status,
    benkKolonner.ventestatus,
    {
        id: 'meldeperioder',
        tittel: 'Periode',
        sortKey: BenkMeldekortKolonne.meldeperioder,
        align: 'right',
        celle: (behandling) => (
            <BenkTabellCelle.Meldeperiode meldeperioder={behandling.meldeperioder} />
        ),
    },
    benkKolonner.sistEndret,
    {
        ...benkKolonner.saksbehandler,
        celle: (behandling) =>
            erMeldekortbehandling(behandling) ? benkKolonner.saksbehandler.celle(behandling) : '-',
    },
    {
        ...benkKolonner.beslutter,
        celle: (behandling) =>
            erMeldekortbehandling(behandling) ? benkKolonner.beslutter.celle(behandling) : '-',
    },
    benkKolonner.handlinger<BenkMeldekort>(
        (behandling) => <Handlinger behandling={behandling} />,
        (rader) => <HandlingerOverskrift rader={rader} />,
    ),
];

export const BenkMeldekortTabell = (props: BenkFaneTabellProps<BenkTab.MELDEKORT>) => (
    <StartMeldekortbehandlingerProvider>
        <BenkTabell kolonner={kolonner} {...props} />
    </StartMeldekortbehandlingerProvider>
);

/** Tildeling av behandlinger og start av nye behandlinger er hver sin valgmodus, så bare én av dem vises om gangen */
const HandlingerOverskrift = ({ rader }: { rader: BenkMeldekort[] }) => {
    const { valgtTildelingType } = useBenkVisning();
    const { velgerMeldekort } = useStartMeldekortbehandlinger();

    return (
        <HStack gap={'space-8'} justify={'end'} wrap={false}>
            {!velgerMeldekort && (
                <BenkTildelFlere behandlinger={rader.filter(erMeldekortbehandling)} />
            )}
            {!valgtTildelingType && <BenkStartMeldekortbehandlinger behandlinger={rader} />}
        </HStack>
    );
};

const Handlinger = ({ behandling }: { behandling: BenkMeldekortMedTilgang }) => {
    const saksnummer = hentVerdi(behandling.saksnummer);

    return behandling.type === BenkBehandlingstype.MELDEKORTBEHANDLING ? (
        <HStack gap={'space-8'} justify={'end'} align={'center'} wrap={false}>
            <InternLenkeKnapp href={meldekortbehandlingUrl(saksnummer, behandling.id)}>
                {'Åpne'}
            </InternLenkeKnapp>
            <BenkBehandlingMeny behandling={behandling} />
            <BenkTildelCheckbox behandling={behandling} />
        </HStack>
    ) : (
        <HStack gap={'space-8'} justify={'end'} align={'center'} wrap={false}>
            <InternLenkeKnapp href={personoversiktUrl(saksnummer, PersonoversiktTab.Meldekort)}>
                {'Åpne'}
            </InternLenkeKnapp>
            <BenkStartMeldekortbehandlingCheckbox meldekort={behandling} />
        </HStack>
    );
};

const Kategori = ({ behandling }: { behandling: BenkMeldekort }) => (
    <Tag
        data-color={benkMeldekortTypeColor[behandling.type]}
        variant={'outline'}
        size={'small'}
        className={style.lysTag}
    >
        {benkMeldekortTypeTekst[behandling.type]}
    </Tag>
);

/**
 * Én tag per type meldeperiodene på raden har.
 * Antallet vises bare når raden har flere enn én meldeperiode.
 */
const Innsendingstyper = ({ behandling }: { behandling: BenkMeldekort }) => {
    const antallPerType: Record<BenkMeldekortInnsendingstype, number> = {
        [BenkMeldekortInnsendingstype.FØRSTE_INNSENDING]: behandling.antallFørsteInnsendinger,
        [BenkMeldekortInnsendingstype.KORRIGERING]: behandling.antallKorrigeringer,
    };
    const typer = Object.values(BenkMeldekortInnsendingstype).filter(
        (type) => antallPerType[type] > 0,
    );
    const visAntall = behandling.antallFørsteInnsendinger + behandling.antallKorrigeringer > 1;

    if (typer.length === 0) {
        return '-';
    }

    return (
        <HStack gap={'space-4'} align={'center'} wrap={false}>
            {typer.map((type) => (
                <Tag
                    key={type}
                    data-color={benkMeldekortInnsendingstypeColor[type]}
                    variant={'outline'}
                    size={'small'}
                    className={style.lysTag}
                >
                    {visAntall
                        ? `${benkMeldekortInnsendingstypeTekst[type]} (${antallPerType[type]})`
                        : benkMeldekortInnsendingstypeTekst[type]}
                </Tag>
            ))}
        </HStack>
    );
};
