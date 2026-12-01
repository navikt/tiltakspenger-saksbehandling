import { isSpanContextValid, trace } from '@opentelemetry/api';
import { Nullable } from '~/types/UtilTypes';

/**
 * Trace-id-en til requesten som pågår, slik at en feil kan kobles til loggene og tracen i Grafana.
 * NAIS sin OTel-autoinstrumentering registrerer tracer-provideren globalt; lokalt finnes den ikke,
 * og da returneres null.
 */
export const hentTraceId = (): Nullable<string> => {
    const spanContext = trace.getActiveSpan()?.spanContext();
    return spanContext && isSpanContextValid(spanContext) ? spanContext.traceId : null;
};
