import { String } from 'effect';

export const snakeCaseColumns = {
  transformQueryNames: String.camelToSnake,
  transformResultNames: String.snakeToCamel,
};
