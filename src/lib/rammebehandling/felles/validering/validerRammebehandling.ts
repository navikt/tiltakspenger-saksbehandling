import { BehandlingSkjemaContext } from '~/lib/rammebehandling/context/BehandlingSkjemaContext';
import { skalJournalføreBarnetilleggNotat } from '~/lib/rammebehandling/context/behandlingSkjemaUtils';
import { Rammebehandling, Rammebehandlingstype } from '~/lib/rammebehandling/typer/Rammebehandling';
import { Omgjøring, RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SøknadsbehandlingResultat } from '~/lib/rammebehandling/typer/Søknadsbehandling';
import { ValideringResultat, ValideringType } from '~/lib/rammebehandling/typer/Validering';
import { erOmgjøringResultat } from '~/lib/rammebehandling/rammebehandlingUtils';
import { søknadsbehandlingValidering } from '~/lib/rammebehandling/søknadsbehandling/handlinger/søknadsbehandlingValidering';
import { revurderingStansValidering } from '~/lib/rammebehandling/revurdering/stans/revurderingStansValidering';
import { revurderingInnvilgelseValidering } from '~/lib/rammebehandling/revurdering/innvilgelse/revurderingInnvilgelseValidering';
import { revurderingForlengelseValidering } from '~/lib/rammebehandling/revurdering/forlengelse/revurderingForlengelseValidering';
import { revurderingOmgjøringValidering } from '~/lib/rammebehandling/revurdering/omgjøring/revurderingOmgjøringValidering';
import {
    PRIORITERING_MANGLER_BEGRUNNELSE,
    prioriteringManglerBegrunnelse,
} from '~/lib/_felles/prioritering/prioriteringUtils';
import { SakProps } from '~/lib/sak/SakTyper';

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
