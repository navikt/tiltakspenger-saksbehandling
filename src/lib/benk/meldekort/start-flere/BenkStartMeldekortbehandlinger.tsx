import { useState } from 'react';
import { BodyLong, BodyShort, Button, Dialog, HStack, Loader, VStack } from '@navikt/ds-react';
import { useSaksbehandler } from '~/lib/saksbehandler/SaksbehandlerContext';
import { useOpprettMeldekortbehandlinger } from '~/lib/meldekort/utils/useOpprettMeldekortbehandlinger';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';
import { personoversiktUrl } from '~/utils/urls';
import { formaterMeldeperiodeKort } from '~/utils/date';
import { hentVerdi } from '~/utils/sladdetVerdi';
import { useBenkVisning } from '../../felles/filter/BenkVisningContext';
import { useBenkFilterNavigasjon } from '../../felles/filter/useBenkFilterNavigasjon';
import { BENK_MINE_TAB } from '../../typer/tabs';
import { BenkMeldekort, BenkMeldekortMedTilgang } from '../../typer/meldekort';
import {
    kanStarteMeldekortbehandling,
    meldekortetsKjedeId,
    useStartMeldekortbehandlinger,
} from './StartMeldekortbehandlingerContext';

type Props = {
    behandlinger: BenkMeldekort[];
};

/** «Start flere behandlinger» i overskriften på meldekorttabellen */
export const BenkStartMeldekortbehandlinger = ({ behandlinger }: Props) => {
    const { kanTildeleFlere, globaleFiltre } = useBenkVisning();
    const { erSaksbehandler } = useSaksbehandler();
    const { velgerMeldekort, setVelgerMeldekort, valgteIder } = useStartMeldekortbehandlinger();
    const { trigger, isMutating, error } = useOpprettMeldekortbehandlinger();
    const [harStartet, setHarStartet] = useState(false);
    // De nye behandlingene er tildelt saksbehandleren, så de vises på mine-fanen
    const { nullstillFilter: visMineBehandlinger } = useBenkFilterNavigasjon(BENK_MINE_TAB);

    const startbare = behandlinger.filter(kanStarteMeldekortbehandling);
    const valgte = startbare.filter((meldekort) => valgteIder.has(meldekort.id));
    const valgtePerSak = grupperPerSak(valgte);

    if (!kanTildeleFlere || !erSaksbehandler) {
        return null;
    }

    if (!velgerMeldekort) {
        return (
            startbare.length > 0 && (
                <Button
                    size={'small'}
                    variant={'secondary'}
                    onClick={() => setVelgerMeldekort(true)}
                >
                    {'Start flere behandlinger'}
                </Button>
            )
        );
    }

    const startAlle = async () => {
        const respons = await trigger({
            kjeder: valgte.map((meldekort) => ({
                sakId: hentVerdi(meldekort.sakId),
                kjedeId: meldekortetsKjedeId(meldekort),
            })),
        });

        if (respons) {
            setHarStartet(true);
            await visMineBehandlinger(globaleFiltre);
            setVelgerMeldekort(false);
        }
    };

    return (
        <HStack gap={'space-8'} justify={'end'}>
            <Dialog>
                <Dialog.Trigger>
                    <Button disabled={valgte.length === 0} variant={'primary'} size={'small'}>
                        {'Start'}
                    </Button>
                </Dialog.Trigger>
                <Dialog.Popup>
                    <Dialog.Header>
                        <Dialog.Title>
                            {`Start ${valgtePerSak.length} meldekortbehandlinger`}
                        </Dialog.Title>
                    </Dialog.Header>
                    <Dialog.Body>
                        <VStack gap={'space-8'}>
                            <BodyLong>
                                {
                                    'Meldekort på samme sak samles i én behandling, og du blir saksbehandler for behandlingene. Hvis opprettelsen er vellykket, vil du videresendes til oversikten over dine tildelte behandlinger.'
                                }
                            </BodyLong>
                            <VStack as={'ul'} gap={'space-4'}>
                                {valgtePerSak.map(({ saksnummer, meldekort }) => (
                                    <li key={saksnummer}>
                                        <InternLenke
                                            href={personoversiktUrl(
                                                saksnummer,
                                                PersonoversiktTab.Meldekort,
                                            )}
                                        >
                                            {saksnummer}
                                        </InternLenke>
                                        <BodyShort size={'small'}>
                                            {meldekort
                                                .map((m) =>
                                                    formaterMeldeperiodeKort(m.meldeperioder[0]),
                                                )
                                                .join(', ')}
                                        </BodyShort>
                                    </li>
                                ))}
                            </VStack>
                            {error && !isMutating && (
                                <Infokort
                                    variant={'feil'}
                                    header={'Feil ved start av behandlinger'}
                                >
                                    {`Feil: ${error.message} (kode ${error.status})`}
                                </Infokort>
                            )}
                            {isMutating && (
                                <Loader size={'xlarge'} title={'Starter behandlinger'} />
                            )}
                        </VStack>
                    </Dialog.Body>
                    <Dialog.Footer>
                        {!harStartet && (
                            <Button loading={isMutating} onClick={startAlle} variant={'primary'}>
                                {'Start'}
                            </Button>
                        )}
                        <Dialog.CloseTrigger>
                            <Button variant={'secondary'}>{'Lukk'}</Button>
                        </Dialog.CloseTrigger>
                    </Dialog.Footer>
                </Dialog.Popup>
            </Dialog>

            <Button onClick={() => setVelgerMeldekort(false)} variant={'secondary'} size={'small'}>
                {'Avbryt'}
            </Button>
        </HStack>
    );
};

/** Speiler grupperingen i backend: meldekortene på samme sak blir én behandling, med periodene i kronologisk rekkefølge */
const grupperPerSak = (meldekort: BenkMeldekortMedTilgang[]) => {
    const perSak = Map.groupBy(meldekort, (m) => hentVerdi(m.saksnummer));

    return [...perSak].map(([saksnummer, meldekortPåSak]) => ({
        saksnummer,
        meldekort: meldekortPåSak.toSorted((a, b) =>
            a.meldeperioder[0].fraOgMed.localeCompare(b.meldeperioder[0].fraOgMed),
        ),
    }));
};
