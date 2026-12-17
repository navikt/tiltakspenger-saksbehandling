import { BehandlingSkjemaContext } from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { skalJournalføreBarnetilleggNotat } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import {
    OppdaterBehandlingDTO,
    Rammebehandling,
    Rammebehandlingstype,
} from '~/lib/rammebehandling/typer/Rammebehandling';
import { Omgjøring, RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SøknadsbehandlingResultat } from '~/lib/rammebehandling/typer/Søknadsbehandling';
import { ValideringResultat, ValideringType } from '~/lib/rammebehandling/typer/Validering';
import { erOmgjøringResultat } from '~/lib/rammebehandling/rammebehandlingUtils';
import { søknadsbehandlingTilDTO } from '~/lib/rammebehandling/søknadsbehandling/handlinger/søknadsbehandlingTilDTO';
import { søknadsbehandlingValidering } from '~/lib/rammebehandling/søknadsbehandling/handlinger/søknadsbehandlingValidering';
import { revurderingStansTilDTO } from '~/lib/rammebehandling/revurdering/stans/revurderingStansTilDTO';
import { revurderingStansValidering } from '~/lib/rammebehandling/revurdering/stans/revurderingStansValidering';
import { revurderingInnvilgelseTilDTO } from '~/lib/rammebehandling/revurdering/innvilgelse/revurderingInnvilgelseTilDTO';
import { revurderingInnvilgelseValidering } from '~/lib/rammebehandling/revurdering/innvilgelse/revurderingInnvilgelseValidering';
import { revurderingForlengelseTilDTO } from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseTilDTO';
import { revurderingForlengelseValidering } from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseValidering';
import { revurderingOmgjøringTilDTO } from '~/lib/rammebehandling/revurdering/omgjøring/revurderingOmgjøringTilDTO';
import { revurderingOmgjøringValidering } from '~/lib/rammebehandling/revurdering/omgjøring/revurderingOmgjøringValidering';
import {
    PRIORITERING_MANGLER_BEGRUNNELSE,
    prioriteringManglerBegrunnelse,
} from '~/lib/_felles/prioritering/prioriteringUtils';
import { SakProps } from '~/lib/sak/SakTyper';
import { Nullable } from '~/types/UtilTypes';

// Gir null dersom skjemaet ikke er utfylt nok til at behandlingen kan lagres
export const tilOppdaterBehandlingDTO = (
    skjema: BehandlingSkjemaContext,
): Nullable<OppdaterBehandlingDTO> => {
    switch (skjema.resultat) {
        case SøknadsbehandlingResultat.INNVILGELSE:
        case SøknadsbehandlingResultat.AVSLAG:
        case SøknadsbehandlingResultat.IKKE_VALGT:
            return søknadsbehandlingTilDTO(skjema);
        case RevurderingResultat.STANS:
            return revurderingStansTilDTO(skjema);
        case RevurderingResultat.INNVILGELSE:
            return revurderingInnvilgelseTilDTO(skjema);
        case RevurderingResultat.FORLENGELSE:
            return revurderingForlengelseTilDTO(skjema);
        case RevurderingResultat.OMGJØRING:
        case RevurderingResultat.OMGJØRING_OPPHØR:
        case RevurderingResultat.OMGJØRING_IKKE_VALGT:
            return revurderingOmgjøringTilDTO(skjema);
        case RevurderingResultat.UBESTEMT:
            return null;
    }

    throw new Error(`Ukjent resultat for rammebehandling - ${skjema satisfies never}`);
};

type ValiderProps = {
    sak: SakProps;
    behandling: Rammebehandling;
    skjema: BehandlingSkjemaContext;
    type: ValideringType;
};

export const validerRammebehandling = ({
    sak,
    behandling,
    skjema,
    type,
}: ValiderProps): ValideringResultat => {
    const resultat = validerSkjemaForResultat({ sak, behandling, skjema, type });

    const errors = [
        ...resultat.errors,
        ...validerPrioritering(skjema),
        ...(type === 'tilBeslutning' ? validerJournalføringAvNotat(skjema) : []),
    ];

    return { errors, warnings: resultat.warnings };
};

const validerSkjemaForResultat = ({
    sak,
    behandling,
    skjema,
    type,
}: ValiderProps): ValideringResultat => {
    switch (skjema.resultat) {
        case SøknadsbehandlingResultat.INNVILGELSE:
        case SøknadsbehandlingResultat.AVSLAG:
        case SøknadsbehandlingResultat.IKKE_VALGT: {
            if (behandling.type !== Rammebehandlingstype.SØKNADSBEHANDLING) {
                throw feilBehandlingForSkjema(behandling, skjema);
            }

            return søknadsbehandlingValidering(sak, behandling, skjema)(type);
        }

        case RevurderingResultat.STANS:
            return revurderingStansValidering(skjema);

        case RevurderingResultat.INNVILGELSE: {
            if (behandling.type !== Rammebehandlingstype.REVURDERING) {
                throw feilBehandlingForSkjema(behandling, skjema);
            }

            return revurderingInnvilgelseValidering(behandling, skjema, sak);
        }

        case RevurderingResultat.FORLENGELSE: {
            if (behandling.resultat !== RevurderingResultat.FORLENGELSE) {
                throw feilBehandlingForSkjema(behandling, skjema);
            }

            return revurderingForlengelseValidering(behandling, skjema, sak);
        }

        case RevurderingResultat.OMGJØRING:
        case RevurderingResultat.OMGJØRING_OPPHØR:
        case RevurderingResultat.OMGJØRING_IKKE_VALGT: {
            if (!erOmgjøring(behandling)) {
                throw feilBehandlingForSkjema(behandling, skjema);
            }

            return revurderingOmgjøringValidering(behandling, skjema, sak);
        }

        case RevurderingResultat.UBESTEMT:
            return {
                errors: ['Revurderingen må konverteres til en annen type før den kan behandles'],
                warnings: [],
            };
    }

    throw new Error(`Ukjent resultat for rammebehandling - ${skjema satisfies never}`);
};

const validerPrioritering = (skjema: BehandlingSkjemaContext): string[] =>
    prioriteringManglerBegrunnelse(
        skjema.erPrioritert,
        skjema.textAreas.prioriteringBegrunnelse.getValue(),
    )
        ? [PRIORITERING_MANGLER_BEGRUNNELSE]
        : [];

const validerJournalføringAvNotat = (skjema: BehandlingSkjemaContext): string[] => {
    const errors: string[] = [];

    if (
        skjema.skalJournalføreNotat.vilkårsvurdering &&
        skjema.textAreas.begrunnelse.getValue() === null
    ) {
        errors.push('Begrunnelsen må være utfylt når notatet skal journalføres');
    }

    if (
        skalJournalføreBarnetilleggNotat(skjema) &&
        skjema.textAreas.barnetilleggBegrunnelse.getValue() === null
    ) {
        errors.push(
            'Begrunnelsen for barnetillegg må være utfylt når den skal journalføres som notat',
        );
    }

    return errors;
};

const erOmgjøring = (behandling: Rammebehandling): behandling is Omgjøring =>
    erOmgjøringResultat(behandling.resultat);

const feilBehandlingForSkjema = (behandling: Rammebehandling, skjema: BehandlingSkjemaContext) =>
    new Error(
        `Skjema med resultat ${skjema.resultat} passer ikke for behandling ${behandling.id} (${behandling.type}, ${behandling.resultat})`,
    );
