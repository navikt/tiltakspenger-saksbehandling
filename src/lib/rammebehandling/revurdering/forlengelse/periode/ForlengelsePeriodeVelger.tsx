import { BodyLong, VStack } from '@navikt/ds-react';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { behandlingUrl } from '~/utils/urls';
import { formaterDatotekst, formaterPeriode } from '~/utils/date';
import { useSak } from '~/lib/sak/SakContext';
import { hentInnvilgedePerioder } from '~/lib/rammebehandling/typer/Innvilgelsesperiode';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import { InnvilgelsesperioderVelger } from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger';
import {
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';

// Tiltakene og periodene velges som ved innvilgelse, avgrenset til tiltakene i vedtaket.
export const ForlengelsePeriodeVelger = () => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();

    const vedtak = hentRammevedtak(sak, behandling.forlengerRammevedtakId);
    const antallSomKanForlenges = behandling.tiltaksdeltakelserIVedtaket.filter(
        (it) => it.kanForlenges,
    ).length;

    const { innvilgelse, forlengesFraOgMed } = skjema;
    const fraOgMed =
        hentInnvilgedePerioder(innvilgelse.innvilgelsesperioder).at(0)?.periode.fraOgMed ??
        forlengesFraOgMed;

    const intro = (
        <BodyLong size={'small'}>
            {`Forlenger vedtaket med innvilgelse ${formaterPeriode(vedtak.opprinneligVedtaksperiode)}. `}
            {`Forlengelsen gjelder fra og med ${formaterDatotekst(fraOgMed)}. `}
            {fraOgMed < forlengesFraOgMed &&
                `Tiltakene som er innvilget i vedtaket fra og med ${formaterDatotekst(fraOgMed)}, videreføres. `}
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

    const ingenKanForlenges = antallSomKanForlenges === 0 && (
        <Infokort variant={'advarsel'} size={'small'}>
            {'Ingen av tiltakene i vedtaket varer lenger enn de er innvilget i vedtaket.'}
            {
                ' Oppdater saksopplysningene dersom tiltaksdeltakelsen er forlenget, eller avbryt forlengelsen.'
            }
        </Infokort>
    );

    // Har saksopplysningene endret seg etter at forlengelsen ble lagret, vises de lagrede periodene fortsatt, så de kan velges bort.
    if (ingenKanForlenges && !innvilgelse.harValgtPeriode) {
        return (
            <VedtakSeksjon>
                <VedtakSeksjon.FullBredde gap={'space-16'}>
                    {intro}
                    {ingenKanForlenges}
                </VedtakSeksjon.FullBredde>
            </VedtakSeksjon>
        );
    }

    return (
        <InnvilgelsesperioderVelger
            intro={
                ingenKanForlenges ? (
                    <VStack gap={'space-16'}>
                        {intro}
                        {ingenKanForlenges}
                    </VStack>
                ) : (
                    intro
                )
            }
            tittel={
                antallSomKanForlenges > 1 && !skjema.erReadonly
                    ? 'Velg tiltak vedtaket skal forlenges for'
                    : null
            }
        />
    );
};
