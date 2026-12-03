import { BodyLong } from '@navikt/ds-react';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { behandlingUrl } from '~/utils/urls';
import { formaterDatotekst, formaterPeriode } from '~/utils/date';
import { useSak } from '~/lib/sak/SakContext';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import { InnvilgelsesperioderVelger } from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger';
import {
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';

// Tiltakene og periodene velges som ved innvilgelse, avgrenset til tiltakene vedtaket kan forlenges for.
export const ForlengelsePeriodeVelger = () => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();

    const vedtak = hentRammevedtak(sak, behandling.forlengerRammevedtakId);
    const { tiltaksdeltakelserSomKanForlenges } = behandling;

    const intro = (
        <BodyLong size={'small'}>
            {`Forlenger vedtaket med innvilgelse ${formaterPeriode(vedtak.opprinneligVedtaksperiode)}. `}
            {`Forlengelsen gjelder fra og med ${formaterDatotekst(skjema.forlengesFraOgMed)}. `}
            <InternLenke
                href={behandlingUrl({
                    saksnummer: sak.saksnummer,
                    id: vedtak.behandlingId,
                })}
            >
                {'Se vedtaket som forlenges'}
            </InternLenke>
        </BodyLong>
    );

    if (tiltaksdeltakelserSomKanForlenges.length === 0) {
        return (
            <VedtakSeksjon>
                <VedtakSeksjon.FullBredde gap={'space-16'}>
                    {intro}
                    <Infokort variant={'advarsel'} size={'small'}>
                        {'Ingen av tiltakene i vedtaket varer lenger enn vedtaket.'}
                        {
                            ' Oppdater saksopplysningene dersom tiltaksdeltakelsen er forlenget, eller avbryt forlengelsen.'
                        }
                    </Infokort>
                </VedtakSeksjon.FullBredde>
            </VedtakSeksjon>
        );
    }

    return (
        <InnvilgelsesperioderVelger
            intro={intro}
            tittel={
                tiltaksdeltakelserSomKanForlenges.length > 1 && !skjema.erReadonly
                    ? 'Velg tiltak vedtaket skal forlenges for'
                    : null
            }
        />
    );
};
