import { Button, Dialog, Radio, RadioGroup, VStack } from '@navikt/ds-react';
import router from 'next/router';
import { useState } from 'react';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { rammebehandlingResultatTekst } from '~/lib/rammebehandling/rammebehandlingTekster';
import { Rammevedtak, VedtakId } from '~/lib/rammebehandling/typer/Rammevedtak';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SakId } from '~/lib/sak/SakTyper';
import { formaterDatotekst, formaterPeriode, formaterTidspunkt } from '~/utils/date';
import { behandlingUrl } from '~/utils/urls';
import { useStartRevurdering } from './useStartRevurdering';

type Props = {
    sakId: SakId;
    forlengbareVedtak: Rammevedtak[];
    åpen: boolean;
    setÅpen: (åpen: boolean) => void;
};

export const OpprettForlengelseModal = ({ sakId, forlengbareVedtak, åpen, setÅpen }: Props) => {
    const [valgtVedtakId, setValgtVedtakId] = useState<VedtakId | null>(null);

    const { startRevurdering, startRevurderingLaster, startRevurderingError } =
        useStartRevurdering(sakId);

    // Velger vedtaket på forhånd når det bare finnes ett.
    const vedtakId =
        valgtVedtakId ?? (forlengbareVedtak.length === 1 ? forlengbareVedtak[0]?.id : null) ?? null;

    const lukkModal = () => {
        setÅpen(false);
        setValgtVedtakId(null);
    };

    return (
        <Dialog open={åpen} onOpenChange={(nesteÅpen) => !nesteÅpen && lukkModal()}>
            <Dialog.Popup>
                <Dialog.Header>
                    <Dialog.Title>{'Opprett forlengelse'}</Dialog.Title>
                </Dialog.Header>

                <Dialog.Body>
                    <VStack gap={'space-16'}>
                        <Infokort variant={'info'} size={'small'}>
                            {
                                'Et vedtak kan forlenges når det fortsatt er innvilget helt til slutten av vedtaksperioden, og dagen etter ikke dekkes av et annet vedtak. Vedtak der slutten er stanset, opphørt eller omgjort av et senere vedtak kan ikke forlenges. I slike tilfeller må det brukes omgjøring.'
                            }
                        </Infokort>

                        <RadioGroup
                            legend={'Velg vedtaket som skal forlenges'}
                            value={vedtakId}
                            onChange={(id: VedtakId) => setValgtVedtakId(id)}
                        >
                            {forlengbareVedtak.map((vedtak) => (
                                <Radio
                                    key={vedtak.id}
                                    value={vedtak.id}
                                    description={beskrivelse(vedtak)}
                                >
                                    {`${rammebehandlingResultatTekst[vedtak.resultat]} iverksatt ${formaterTidspunkt(vedtak.opprettet)}`}
                                </Radio>
                            ))}
                        </RadioGroup>

                        {startRevurderingError && (
                            <Infokort variant={'feil'} size={'small'}>
                                {startRevurderingError.message}
                            </Infokort>
                        )}
                    </VStack>
                </Dialog.Body>

                <Dialog.Footer>
                    <Button
                        variant={'primary'}
                        type={'button'}
                        loading={startRevurderingLaster}
                        disabled={!vedtakId}
                        onClick={() => {
                            if (!vedtakId) {
                                return;
                            }

                            startRevurdering({
                                revurderingType: RevurderingResultat.FORLENGELSE,
                                rammevedtakIdSomForlenges: vedtakId,
                            }).then((behandling) => {
                                if (behandling) {
                                    lukkModal();
                                    router.push(behandlingUrl(behandling));
                                }
                            });
                        }}
                    >
                        {'Opprett forlengelse'}
                    </Button>

                    <Dialog.CloseTrigger>
                        <Button variant={'secondary'} type={'button'}>
                            {'Avbryt'}
                        </Button>
                    </Dialog.CloseTrigger>
                </Dialog.Footer>
            </Dialog.Popup>
        </Dialog>
    );
};

const beskrivelse = (vedtak: Rammevedtak): string => {
    const innvilget = vedtak.gjeldendeInnvilgetPerioder.map(formaterPeriode).join(', ');
    const forlengesFraOgMed = vedtak.gyldigeKommandoer.FORLENG?.forlengesFraOgMed;

    return [
        `Innvilget ${innvilget}`,
        forlengesFraOgMed && `forlenges fra ${formaterDatotekst(forlengesFraOgMed)}`,
    ]
        .filter(Boolean)
        .join(', ');
};
