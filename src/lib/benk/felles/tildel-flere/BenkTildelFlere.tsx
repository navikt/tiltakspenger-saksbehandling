import { useState } from 'react';
import { BenkTildelFlereMeny } from './BenkTildelFlereMeny';
import { BehandlingSomKanBatchTildeles, useBenkVisning } from '../filter/BenkVisningContext';
import { BodyLong, Button, Dialog, HStack, Loader, VStack } from '@navikt/ds-react';
import { useTildelRammebehandling } from '~/lib/rammebehandling/felles/tildel/useTildelRammebehandling';
import { useTildelTilbakekrevinger } from '~/lib/tilbakekreving/tildel/useTildelTilbakekrevinger';
import { useTildelMeldekortbehandlinger } from '~/lib/meldekort/utils/useTildelMeldekortbehandlinger';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { behandlingUrl, meldekortbehandlingUrl, personoversiktUrl } from '~/utils/urls';
import { PersonoversiktTab } from '~/lib/personoversikt/Personoversikt';
import { useBenkFilterNavigasjon } from '../filter/useBenkFilterNavigasjon';
import { BENK_MINE_TAB } from '../../typer/tabs';
import { BenkBehandlingstype } from '../../typer/felles';
import { hentVerdi } from '~/utils/sladdetVerdi';
import { Saksnummer } from '~/lib/sak/Saksnummer';

type Props = {
    behandlinger: Array<BehandlingSomKanBatchTildeles>;
};

export const BenkTildelFlere = ({ behandlinger }: Props) => {
    const {
        valgtTildeling,
        valgtTildelingType,
        setValgtTildelingType,
        kanTildeleFlere,
        globaleFiltre,
    } = useBenkVisning();
    const rammebehandlingTildeling = useTildelRammebehandling();
    const tilbakekrevingTildeling = useTildelTilbakekrevinger();
    const meldekortbehandlingTildeling = useTildelMeldekortbehandlinger();
    const [harTildelt, setHarTildelt] = useState(false);
    // Etter tildelingen vises mine-fanen uten lokale filtre, mens de globale filtrene beholdes
    const { nullstillFilter: visMineBehandlinger } = useBenkFilterNavigasjon(BENK_MINE_TAB);

    // sakId og saksnummer er sladdet på rader uten tilgang, og en slik rad kan ikke tildeles.
    // Avkryssingen finnes bare på rader med tilgang og med gyldige kommandoer, så lista er i praksis den samme.
    // Filteret står her for at det vi viser og det vi sender, alltid skal være det samme.
    const tildelbare = valgtTildeling.flatMap((behandling) => {
        const sakId = hentVerdi(behandling.sakId);
        const saksnummer = hentVerdi(behandling.saksnummer);

        return sakId !== null && saksnummer !== null ? [{ behandling, sakId, saksnummer }] : [];
    });

    // Hver fane på benken har én behandlingstype, så i praksis er bare én av listene ikke tom.
    const rammebehandlinger = tildelbare.flatMap(({ behandling, sakId }) =>
        behandling.type === BenkBehandlingstype.SØKNADSBEHANDLING ||
        behandling.type === BenkBehandlingstype.REVURDERING
            ? [{ behandlingId: behandling.id, sakId }]
            : [],
    );
    const tilbakekrevinger = tildelbare.flatMap(({ behandling, sakId }) =>
        behandling.type === BenkBehandlingstype.TILBAKEKREVING
            ? [{ tilbakekrevingId: behandling.id, sakId }]
            : [],
    );
    const meldekortbehandlinger = tildelbare.flatMap(({ behandling, sakId }) =>
        behandling.type === BenkBehandlingstype.MELDEKORTBEHANDLING
            ? [{ behandlingId: behandling.id, sakId }]
            : [],
    );

    const tildelinger = [
        rammebehandlingTildeling,
        tilbakekrevingTildeling,
        meldekortbehandlingTildeling,
    ];
    const isMutating = tildelinger.some((tildeling) => tildeling.isMutating);
    const error = tildelinger.find((tildeling) => tildeling.error)?.error;
    const harFeilet = error && !isMutating;

    const tildelAlle = async () => {
        const tildelt = await Promise.all([
            rammebehandlinger.length === 0 ||
                rammebehandlingTildeling
                    .trigger({ behandlinger: rammebehandlinger, returnerSaker: false })
                    .then(Boolean),
            tilbakekrevinger.length === 0 ||
                tilbakekrevingTildeling.trigger({ tilbakekrevinger }).then(Boolean),
            meldekortbehandlinger.length === 0 ||
                meldekortbehandlingTildeling
                    .trigger({ behandlinger: meldekortbehandlinger })
                    .then(Boolean),
        ]);

        if (tildelt.every(Boolean)) {
            setHarTildelt(true);
            await visMineBehandlinger(globaleFiltre);
            setValgtTildelingType(null);
        }
    };

    if (!kanTildeleFlere) {
        return null;
    }

    if (!valgtTildelingType) {
        return <BenkTildelFlereMeny behandlinger={behandlinger} />;
    }

    return (
        <HStack gap={'space-8'} justify={'end'}>
            <Dialog>
                <Dialog.Trigger>
                    <Button disabled={tildelbare.length === 0} variant={'primary'} size={'small'}>
                        Tildel
                    </Button>
                </Dialog.Trigger>
                <Dialog.Popup>
                    <Dialog.Header>
                        <Dialog.Title>
                            {`Tildel meg ${tildelbare.length} behandlinger`}
                        </Dialog.Title>
                    </Dialog.Header>
                    <Dialog.Body>
                        <BodyLong>
                            Du vil tildeles følgende behandlinger. Hvis tildelingen er vellykket vil
                            du videresendes til oversikt over dine tildelte behandlinger.
                        </BodyLong>
                        <VStack as={'ul'} gap={'space-4'}>
                            {tildelbare.map(({ behandling, saksnummer }) => {
                                const url = tildelingUrl(behandling, saksnummer);
                                return (
                                    <li key={behandling.id}>
                                        <InternLenke href={url}>{url}</InternLenke>
                                    </li>
                                );
                            })}
                        </VStack>
                        {harFeilet && (
                            <Infokort
                                variant={'feil'}
                                header={'Feil ved tildeling'}
                            >{`Feil: ${error.message} (kode ${error.status})`}</Infokort>
                        )}
                        {isMutating && (
                            <Loader size={'xlarge'} title={'Tildeler deg behandlinger'} />
                        )}
                    </Dialog.Body>
                    <Dialog.Footer>
                        {!harTildelt && (
                            <Button loading={isMutating} onClick={tildelAlle} variant={'primary'}>
                                Tildel
                            </Button>
                        )}
                        <Dialog.CloseTrigger>
                            <Button variant={'secondary'}>Lukk</Button>
                        </Dialog.CloseTrigger>
                    </Dialog.Footer>
                </Dialog.Popup>
            </Dialog>

            <Button
                onClick={() => setValgtTildelingType(null)}
                variant={'secondary'}
                size={'small'}
            >
                Avbryt
            </Button>
        </HStack>
    );
};

const tildelingUrl = (behandling: BehandlingSomKanBatchTildeles, saksnummer: Saksnummer) => {
    switch (behandling.type) {
        case BenkBehandlingstype.TILBAKEKREVING:
            return personoversiktUrl(saksnummer, PersonoversiktTab.Tilbakekreving);
        case BenkBehandlingstype.SØKNADSBEHANDLING:
        case BenkBehandlingstype.REVURDERING:
            return behandlingUrl({ id: behandling.id, saksnummer });
        default:
            return meldekortbehandlingUrl(saksnummer, behandling.id);
    }
};
