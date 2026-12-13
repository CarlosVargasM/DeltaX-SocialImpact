import { number, label } from './csv.mjs';

export function analyze(input) {
    const communities = new Map();
    input.forEach((row, i) => {
        const community = label(row, 'comunidad', i);
        const producers = number(row, 'productores', i, { integer: true });
        const households = number(row, 'hogares', i, { integer: true });
        const value = number(row, 'valor_agricola', i);
        const retained = number(row, 'valor_productores', i, { max: value });
        const totals = communities.get(community) ?? [0, 0, 0, 0];
        communities.set(community, totals.map((total, j) => total + [producers, households, value, retained][j]));
    });
    const rows = [...communities].map(([name, [producers, households, value, retained]]) =>
        [name, producers, households, value, retained, value ? retained / value * 100 : 'Sin valor registrado']);
    const households = rows.reduce((sum, row) => sum + row[2], 0);
    return {
        columns: ['Comunidad', 'Productores', 'Hogares', 'Valor agrícola', 'Valor para productores', 'Valor para productores (%)'],
        rows, summary: communities.size + ' comunidades · ' + households + ' hogares registrados',
    };
}
