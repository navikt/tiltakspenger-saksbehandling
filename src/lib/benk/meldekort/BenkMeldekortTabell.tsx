import { HStack } from '@navikt/ds-react';
import { BenkMeldekort, BenkMeldekortKolonne, BenkMeldekortMedTilgang } from '../typer/meldekort';
import { BenkBehandlingstype } from '../typer/felles';
import { BenkTab } from '../typer/tabs';
import { benkMeldekortTypeTekst } from '../utils/benkTekster';
import { InternLenkeKnapp } from '~/lib/_felles/intern-lenke/InternLenkeKnapp';
import { meldekortbehandlingUrl, meldeperiodeUrl, personoversiktUrl } from '~/utils/urls';
import { hentVerdi } from '~/utils/sladdetVerdi';
import { BenkBehandlingMeny } from '../felles/BenkBehandlingMeny';
import { BenkFaneTabellProps, BenkTabell } from '../felles/tabell/BenkTabell';
import { BenkKolonne } from '../felles/tabell/BenkKolonne';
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
import { MeldeperiodekjedeTab } from '~/lib/meldekort/meldeperiodekjede/høyre-seksjon/MeldeperiodekjedeHøyreSeksjon';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';

/** Innsendte og korrigerte meldekort er ikke behandlinger, og tildeles derfor ikke noen */
const erMeldekortbehandling = (behandling: BenkMeldekort) =>
    behandling.type === BenkBehandlingstype.MELDEKORTBEHANDLING;

const kolonner: BenkKolonne<BenkMeldekort, BenkMeldekortKolonne>[] = [
    benkKolonner.fnr,
    {
        id: 'type',
        tittel: 'Type',
        sortKey: BenkMeldekortKolonne.type,
        celle: (behandling) => <Type behandling={behandling} />,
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
    benkKolonner.beløp,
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
            <InternLenkeKnapp
                href={
                    behandling.meldeperioder.length > 1
                        ? personoversiktUrl(saksnummer, PersonoversiktTab.Meldekort)
                        : meldeperiodeUrl(
                              saksnummer,
                              behandling.meldeperioder[0],
                              MeldeperiodekjedeTab.BrukersMeldekort,
                          )
                }
            >
                {'Åpne'}
            </InternLenkeKnapp>
            <BenkStartMeldekortbehandlingCheckbox meldekort={behandling} />
        </HStack>
    );
};

/** Meldekortene fra bruker samles på én rad per sak, og antallet ubehandlede vises når det er flere enn ett */
const Type = ({ behandling }: { behandling: BenkMeldekort }) => {
    const tekst = benkMeldekortTypeTekst[behandling.type];
    const antall = behandling.meldeperioder.length;

    return erMeldekortbehandling(behandling) || antall === 1 ? tekst : `${tekst} (${antall})`;
};
