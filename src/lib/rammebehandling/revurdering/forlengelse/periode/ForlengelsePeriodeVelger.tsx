import {
    BodyLong,
    BodyShort,
    Button,
    Checkbox,
    Heading,
    HGrid,
    HStack,
    VStack,
} from '@navikt/ds-react';
import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { VedtakSeksjon } from '~/lib/rammebehandling/felles/layout/seksjon/VedtakSeksjon';
import { Datovelger } from '~/lib/_felles/datovelger/Datovelger';
import { Infokort } from '~/lib/_felles/infokort/Infokort';
import { InternLenke } from '~/lib/_felles/intern-lenke/InternLenke';
import { behandlingUrl } from '~/utils/urls';
import { dateTilISOTekst, formaterDatotekst, formaterPeriode, forrigeDag } from '~/utils/date';
import { useSak } from '~/lib/sak/SakContext';
import { hentRammevedtak } from '~/lib/sak/sakUtils';
import {
    hentInnvilgbarePerioder,
    hentTiltaksdeltakelser,
} from '~/lib/rammebehandling/rammebehandlingUtils';
import {
    AntallDagerForDelperioder,
    AntallDagerVelger,
    TiltaksdeltakelseOpplysninger,
} from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger';
import { InnvilgbarTiltaksperiode } from '~/lib/rammebehandling/typer/Tiltaksdeltakelse';
import {
    ForlengetTiltaksdeltakelseSkjema,
    hentForlengelseAntallDager,
    useForlengelseBehandling,
    useRevurderingForlengelseSkjema,
    useRevurderingForlengelseSkjemaDispatch,
} from '~/lib/rammebehandling/context/revurdering/revurderingForlengelseSkjemaContext';
import { classNames } from '~/utils/classNames';
import { Dato } from '~/types/DatoTid';

import style from '~/lib/rammebehandling/felles/innvilgelsesperiode/InnvilgelsesperioderVelger.module.css';

export const ForlengelsePeriodeVelger = () => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();

    const vedtak = hentRammevedtak(sak, behandling.forlengerRammevedtakId);
    const innvilgbarePerioder = hentInnvilgbarePerioder(behandling);
    const tiltaksdeltakelserSomKanForlenges = behandling.tiltaksdeltakelserSomKanForlenges
        .map((id) => innvilgbarePerioder.find((t) => t.internDeltakelseId === id))
        .filter((t) => t !== undefined);
    const erFlereTiltak = tiltaksdeltakelserSomKanForlenges.length > 1;
    // Ved flere valgte tiltak deles forlengelsen opp der et tiltak slutter, og antall dager velges for hver delperiode under tiltakene.
    const erFlereValgt = skjema.tiltaksdeltakelser.length > 1;

    return (
        <VedtakSeksjon>
            <VedtakSeksjon.FullBredde>
                <VStack gap={'space-16'}>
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

                    {tiltaksdeltakelserSomKanForlenges.length === 0 && (
                        <Infokort variant={'advarsel'} size={'small'}>
                            {'Ingen av tiltakene i vedtaket varer lenger enn vedtaket.'}
                            {
                                ' Oppdater saksopplysningene dersom tiltaksdeltakelsen er forlenget, eller avbryt forlengelsen.'
                            }
                        </Infokort>
                    )}

                    {erFlereTiltak && !skjema.erReadonly && (
                        <BodyShort size={'small'} weight={'semibold'}>
                            {'Hvilke tiltak skal vedtaket forlenges for?'}
                        </BodyShort>
                    )}

                    {tiltaksdeltakelserSomKanForlenges.map((tiltaksdeltakelse) => (
                        <ForlengelseTiltak
                            tiltaksdeltakelse={tiltaksdeltakelse}
                            valgt={skjema.tiltaksdeltakelser.find(
                                (it) =>
                                    it.internDeltakelseId === tiltaksdeltakelse.internDeltakelseId,
                            )}
                            visCheckbox={erFlereTiltak}
                            visDelperioder={!erFlereValgt}
                            key={tiltaksdeltakelse.internDeltakelseId}
                        />
                    ))}

                    {erFlereValgt && skjema.innvilgelse.harValgtPeriode && (
                        <AntallDagerForDelperioder
                            innvilgelsesperioder={skjema.innvilgelse.innvilgelsesperioder}
                            tiltakSomKanVelges={tiltaksdeltakelserSomKanForlenges.map(
                                ({ internDeltakelseId, typeNavn, periode }) => ({
                                    internDeltakelseId,
                                    erReversertOpphør: false,
                                    typeNavn,
                                    innvilgbarePerioder: [periode],
                                    erGyldig: true,
                                }),
                            )}
                        />
                    )}
                </VStack>
            </VedtakSeksjon.FullBredde>
        </VedtakSeksjon>
    );
};

type ForlengelseTiltakProps = {
    tiltaksdeltakelse: InnvilgbarTiltaksperiode;
    valgt: ForlengetTiltaksdeltakelseSkjema | undefined;
    // Ved flere tiltak velges tiltakene som skal forlenges med en checkbox i boksen.
    visCheckbox: boolean;
    // Ved ett valgt tiltak velges antall dager for delperioder av forlengelsen i boksen.
    visDelperioder: boolean;
};

const ForlengelseTiltak = ({
    tiltaksdeltakelse,
    valgt,
    visCheckbox,
    visDelperioder,
}: ForlengelseTiltakProps) => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const dispatch = useRevurderingForlengelseSkjemaDispatch();

    const { internDeltakelseId, typeNavn } = tiltaksdeltakelse;
    const sisteMuligeDato = tiltaksdeltakelse.periode.tilOgMed;
    const deltakelse = hentTiltaksdeltakelser(behandling).find(
        (it) => it.internDeltakelseId === internDeltakelseId,
    );

    return (
        <HGrid
            columns={{ xs: 1, md: '2fr 3fr' }}
            gap={'space-24'}
            className={style.tiltak}
            role={'group'}
            aria-label={typeNavn}
        >
            <VStack gap={'space-8'}>
                <HStack gap={'space-8'} align={'center'} wrap={false}>
                    {visCheckbox && (
                        <Checkbox
                            size={'small'}
                            hideLabel={true}
                            checked={!!valgt}
                            readOnly={skjema.erReadonly}
                            onChange={(event) =>
                                dispatch({
                                    type: 'velgForlengelseTiltaksdeltakelse',
                                    payload: {
                                        internDeltakelseId,
                                        valgt: event.target.checked,
                                        behandling,
                                        sak,
                                    },
                                })
                            }
                        >
                            {typeNavn}
                        </Checkbox>
                    )}
                    <Heading size={'xsmall'} level={'3'}>
                        {typeNavn}
                    </Heading>
                </HStack>
                {deltakelse && (
                    <VStack gap={'space-8'} className={classNames(visCheckbox && style.detaljer)}>
                        <TiltaksdeltakelseOpplysninger deltakelse={deltakelse} />
                    </VStack>
                )}
            </VStack>

            {valgt &&
                (visDelperioder ? (
                    <ForlengelseDelperioder
                        internDeltakelseId={internDeltakelseId}
                        tilOgMed={valgt.tilOgMed}
                        sisteMuligeDato={sisteMuligeDato}
                    />
                ) : (
                    <Datovelger
                        label={'Til og med'}
                        size={'small'}
                        minDate={skjema.forlengesFraOgMed}
                        maxDate={sisteMuligeDato}
                        defaultMonth={new Date(valgt.tilOgMed ?? skjema.forlengesFraOgMed)}
                        defaultSelected={valgt.tilOgMed}
                        selected={valgt.tilOgMed}
                        readOnly={skjema.erReadonly}
                        onDateChange={(valgtDato) => {
                            if (valgtDato) {
                                dispatch({
                                    type: 'settForlengelseTilOgMed',
                                    payload: {
                                        internDeltakelseId,
                                        tilOgMed: dateTilISOTekst(valgtDato),
                                        behandling,
                                        sak,
                                    },
                                });
                            }
                        }}
                    />
                ))}
        </HGrid>
    );
};

type ForlengelseDelperioderProps = {
    internDeltakelseId: string;
    tilOgMed: Dato | undefined;
    sisteMuligeDato: Dato;
};

const ForlengelseDelperioder = ({
    internDeltakelseId,
    tilOgMed,
    sisteMuligeDato,
}: ForlengelseDelperioderProps) => {
    const { sak } = useSak();
    const behandling = useForlengelseBehandling();
    const skjema = useRevurderingForlengelseSkjema();
    const dispatch = useRevurderingForlengelseSkjemaDispatch();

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
            payload: {
                internDeltakelseId,
                tilOgMed: dateTilISOTekst(valgtDato),
                behandling,
                sak,
            },
        });
    };

    if (delperioder.length === 0) {
        return (
            <Datovelger
                label={'Til og med'}
                size={'small'}
                minDate={skjema.forlengesFraOgMed}
                maxDate={sisteMuligeDato}
                defaultMonth={new Date(tilOgMed ?? skjema.forlengesFraOgMed)}
                defaultSelected={tilOgMed}
                selected={tilOgMed}
                readOnly={skjema.erReadonly}
                onDateChange={settTilOgMed}
            />
        );
    }

    return (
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
                            label={'Til og med'}
                            size={'small'}
                            description={
                                delperioder.length > 1
                                    ? `Fra og med ${formaterDatotekst(periode.fraOgMed)}`
                                    : undefined
                            }
                            minDate={erSiste ? skjema.forlengesFraOgMed : periode.fraOgMed}
                            maxDate={
                                erSiste
                                    ? sisteMuligeDato
                                    : forrigeDag(delperioder.atNonNull(index + 1).periode.tilOgMed)
                            }
                            defaultMonth={new Date(periode.tilOgMed)}
                            defaultSelected={periode.tilOgMed}
                            selected={periode.tilOgMed}
                            readOnly={skjema.erReadonly}
                            onDateChange={(valgtDato) => {
                                if (erSiste) {
                                    settTilOgMed(valgtDato);
                                } else if (valgtDato) {
                                    dispatch({
                                        type: 'settForlengelseDelperiodeTilOgMed',
                                        payload: { index, tilOgMed: dateTilISOTekst(valgtDato) },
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
                    onClick={() => dispatch({ type: 'leggTilForlengelseDelperiode', payload: {} })}
                >
                    {'Legg til periode'}
                </Button>
            )}
        </VStack>
    );
};
