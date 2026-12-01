import { expect, test } from '@jest/globals';
import { erJuletid, juleeffekterErPå } from './juletid';

test('juletiden varer fra 1. desember til og med 13. januar', () => {
    expect(erJuletid(new Date(2026, 10, 30, 23, 59))).toBe(false);
    expect(erJuletid(new Date(2026, 11, 1, 0, 0))).toBe(true);
    expect(erJuletid(new Date(2026, 11, 31, 23, 59))).toBe(true);
    expect(erJuletid(new Date(2027, 0, 13, 23, 59))).toBe(true);
    expect(erJuletid(new Date(2027, 0, 14, 0, 0))).toBe(false);
});

test('juleeffektene er på med mindre saksbehandler har slått dem av', () => {
    expect(juleeffekterErPå(undefined)).toBe(true);
    expect(juleeffekterErPå('true')).toBe(true);
    expect(juleeffekterErPå('false')).toBe(false);
});
