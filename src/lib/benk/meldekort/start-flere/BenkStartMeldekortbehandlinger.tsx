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
import { BenkMeldekort } from '../../typer/meldekort';
import {
    kanStarteMeldekortbehandling,
    meldeperiodensKjedeId,
    useStartMeldekortbehandlinger,
} from './StartMeldekortbehandlingerContext';

type Props = {
    behandlinger: BenkMeldekort[];
};

/** «Start behandlinger» i overskriften på meldekorttabellen */
export const BenkStartMeldekortbehandlinger = ({ behandlinger }: Props) => {
    const { kanTildeleFlere, globaleFiltre } = useBenkVisning();
    const { erSaksbehandler } = useSaksbehandler();
    const { velgerMeldekort, setVelgerMeldekort, valgteIder } = useStartMeldekortbehandlinger();
    const { trigger, isMutating, error } = useOpprettMeldekortbehandlinger();
    const [harStartet, setHarStartet] = useState(false);
    // De nye behandlingene er tildelt saksbehandleren, så de vises på mine-fanen
    const { nullstillFilter: visMineBehandlinger } = useBenkFilterNavigasjon(BENK_MINE_TAB);

    const startbare = behandlinger.filter(kanStarteMeldekortbehandling);
    // Meldekortene fra bruker står på én rad per sak, så hver valgt rad blir én behandling
    const valgte = startbare.filter((meldekort) => valgteIder.has(meldekort.id));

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
                    {'Start behandlinger'}
                </Button>
            )
        );
    }

    const startAlle = async () => {
        const respons = await trigger({
            kjeder: valgte.flatMap((meldekort) =>
                meldekort.meldeperioder.map((periode) => ({
                    sakId: hentVerdi(meldekort.sakId),
                    kjedeId: meldeperiodensKjedeId(periode),
                })),
            ),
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
                            {`Start ${valgte.length} meldekortbehandlinger`}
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
                                {valgte.map((meldekort) => (
                                    <li key={meldekort.id}>
                                        <InternLenke
                                            href={personoversiktUrl(
                                                hentVerdi(meldekort.saksnummer),
                                                PersonoversiktTab.Meldekort,
                                            )}
                                        >
                                            {hentVerdi(meldekort.saksnummer)}
                                        </InternLenke>
                                        <BodyShort size={'small'}>
                                            {meldekort.meldeperioder
                                                .map(formaterMeldeperiodeKort)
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
