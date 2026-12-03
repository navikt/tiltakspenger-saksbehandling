import { BodyLong, Button, HStack, VStack } from '@navikt/ds-react';
import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { Datovelger } from '~/lib/_felles/datovelger/Datovelger';
import { dateTilISOTekst, formaterDatotekst, formaterPeriode, forrigeDag } from '~/utils/date';
import { useSak } from '~/lib/sak/SakContext';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import { hentInnvilgbarePerioder } from '~/lib/rammebehandling/rammebehandlingUtils';
import { AntallDagerVelger } from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger';
import style from './ForlengelsePeriodeVelger.module.css';
import { ForlengelseTiltakVelger } from '~/lib/rammebehandling/revurdering/forlengelse/periode/ForlengelseTiltakVelger';
import {
    hentForlengelseAntallDager,
    hentForlengelseTilOgMed,
    hentForlengelseTiltaksdeltakelse,
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
    useRevurderingForlengelseSkjemaDispatch,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';

export const ForlengelsePeriodeVelger = () => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const dispatch = useRevurderingForlengelseSkjemaDispatch();

    const vedtak = hentRammevedtak(sak, behandling.forlengerRammevedtakId);
    const tilOgMed = hentForlengelseTilOgMed(skjema);
    const innvilgbarePerioder = hentInnvilgbarePerioder(behandling);
    const tiltaksdeltakelserSomKanForlenges = behandling.tiltaksdeltakelserSomKanForlenges
        .map((id) => innvilgbarePerioder.find((t) => t.internDeltakelseId === id))
        .filter((t) => t !== undefined);
    const valgtTiltaksdeltakelse = tiltaksdeltakelserSomKanForlenges.find(
        (t) => t.internDeltakelseId === hentForlengelseTiltaksdeltakelse(skjema),
    );
    const sisteMuligeDato = valgtTiltaksdeltakelse?.periode.tilOgMed;
    const delperioder = skjema.innvilgelse.harValgtPeriode
        ? hentForlengelseAntallDager(skjema.innvilgelse)
        : [];
    const sisteDelperiode = delperioder.at(-1)?.periode;
    // Den siste delperioden deles i to når det legges til en periode, og må derfor vare minst to dager.
    const kanLeggeTilDelperiode =
        sisteDelperiode !== undefined && sisteDelperiode.fraOgMed < sisteDelperiode.tilOgMed;

    const settTilOgMed = (valgtDato: Date | undefined) => {
        if (!valgtDato) {
            return;
        }

        dispatch({
            type: 'settForlengelseTilOgMed',
            payload: { tilOgMed: dateTilISOTekst(valgtDato), behandling, sak },
        });
    };

    return (
        <VedtakSeksjon>
            <VedtakSeksjon.Venstre>
                <VStack gap={'space-16'}>
                    <BodyLong size={'small'}>
                        {`Forlenger vedtaket med innvilgelse ${formaterPeriode(vedtak.opprinneligVedtaksperiode)}. `}
                        {`Forlengelsen gjelder fra og med ${formaterDatotekst(skjema.forlengesFraOgMed)}.`}
                    </BodyLong>
                    <ForlengelseTiltakVelger
                        tiltaksdeltakelser={tiltaksdeltakelserSomKanForlenges}
                    />
                    {delperioder.length === 0 ? (
                        <Datovelger
                            label={'Forleng til og med'}
                            size={'small'}
                            minDate={skjema.forlengesFraOgMed}
                            maxDate={sisteMuligeDato}
                            defaultMonth={new Date(tilOgMed ?? skjema.forlengesFraOgMed)}
                            defaultSelected={tilOgMed}
                            selected={tilOgMed}
                            readOnly={skjema.erReadonly}
                            disabled={tiltaksdeltakelserSomKanForlenges.length === 0}
                            onDateChange={settTilOgMed}
                        />
                    ) : (
                        <VStack gap={'space-8'}>
                            {delperioder.map(({ periode }, index) => {
                                const erSiste = index === delperioder.length - 1;

                                return (
                                    <HStack
                                        key={erSiste ? 'siste' : `${index}-${periode.fraOgMed}`}
                                        gap={'space-16'}
                                        align={'end'}
                                    >
                                        <Datovelger
                                            label={erSiste ? 'Forleng til og med' : 'Til og med'}
                                            size={'small'}
                                            description={
                                                delperioder.length > 1
                                                    ? `Fra og med ${formaterDatotekst(periode.fraOgMed)}`
                                                    : undefined
                                            }
                                            minDate={
                                                erSiste
                                                    ? skjema.forlengesFraOgMed
                                                    : periode.fraOgMed
                                            }
                                            maxDate={
                                                erSiste
                                                    ? sisteMuligeDato
                                                    : forrigeDag(
                                                          delperioder.atNonNull(index + 1).periode
                                                              .tilOgMed,
                                                      )
                                            }
                                            defaultMonth={new Date(periode.tilOgMed)}
                                            defaultSelected={periode.tilOgMed}
                                            selected={periode.tilOgMed}
                                            readOnly={skjema.erReadonly}
                                            disabled={
                                                tiltaksdeltakelserSomKanForlenges.length === 0
                                            }
                                            onDateChange={(valgtDato) => {
                                                if (erSiste) {
                                                    settTilOgMed(valgtDato);
                                                } else if (valgtDato) {
                                                    dispatch({
                                                        type: 'settForlengelseDelperiodeTilOgMed',
                                                        payload: {
                                                            index,
                                                            tilOgMed: dateTilISOTekst(valgtDato),
                                                        },
                                                    });
                                                }
                                            }}
                                        />
                                        <AntallDagerVelger
                                            label={'Dager per meldeperiode'}
                                            index={index}
                                            antallDager={delperioder}
                                        />
                                        {!skjema.erReadonly && delperioder.length > 1 && (
                                            <Button
                                                type={'button'}
                                                variant={'tertiary'}
                                                size={'small'}
                                                icon={<TrashIcon title={'Fjern periode'} />}
                                                onClick={() =>
                                                    dispatch({
                                                        type: 'fjernForlengelseDelperiode',
                                                        payload: { index },
                                                    })
                                                }
                                            />
                                        )}
                                    </HStack>
                                );
                            })}
                            {!skjema.erReadonly && kanLeggeTilDelperiode && (
                                <Button
                                    type={'button'}
                                    variant={'secondary'}
                                    size={'small'}
                                    icon={<PlusIcon aria-hidden />}
                                    className={style.leggTilKnapp}
                                    onClick={() =>
                                        dispatch({
                                            type: 'leggTilForlengelseDelperiode',
                                            payload: {},
                                        })
                                    }
                                >
                                    {'Legg til periode'}
                                </Button>
                            )}
                        </VStack>
                    )}
                </VStack>
            </VedtakSeksjon.Venstre>
        </VedtakSeksjon>
    );
};
