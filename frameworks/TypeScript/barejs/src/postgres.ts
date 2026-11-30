import { SQL } from "bun";

export interface World {
  id: number;
  randomnumber: number;
}

export interface Fortune {
  id: number;
  message: string;
}

const sql = new SQL({
  url: "postgres://benchmarkdbuser:benchmarkdbpass@tfb-database:5432/hello_world",
  max: 1
});

export function rand(): number {
  return Math.ceil(Math.random() * 10000);
}

export const getFortunes = () =>
  sql<Fortune[]>`SELECT id, message FROM fortune`;

export const findWorld = (id: number) =>
  sql<World[]>`SELECT id, randomnumber FROM world WHERE id = ${id}`.then(
    (rows) => ({ id: rows[0]!.id, randomNumber: rows[0]!.randomnumber })
  );

export const findAndMutateWorld = (id: number) =>
  sql<World[]>`SELECT id, randomnumber FROM world WHERE id = ${id}`.then(
    (rows) => ({ id: rows[0]!.id, randomNumber: rand() })
  );

export const bulkUpdateWorlds = (worlds: Array<{ id: number; randomNumber: number }>) => {
  const sorted = worlds.toSorted((a, b) => a.id - b.id);
  const values = new Array(sorted.length);
  for (let i = 0; i < sorted.length; i++) {
    values[i] = [sorted[i]!.id, sorted[i]!.randomNumber];
  }
  return sql`UPDATE world SET randomnumber = (update_data.randomnumber)::int
    FROM (VALUES ${sql(values)}) AS update_data (id, randomnumber)
    WHERE world.id = (update_data.id)::int`;
};
