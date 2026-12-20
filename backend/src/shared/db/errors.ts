import { AppError } from '../errors/AppError.js';

interface PostgrestLikeError {
  code?: string;
  message: string;
}

/**
 * Converts database errors into API errors. Constraint violations become 400s;
 * moderation rules raised by database triggers become 403s. Anything else is
 * re-thrown and ends up as a 500.
 */
export const throwDbError = (error: PostgrestLikeError): never => {
  switch (error.code) {
    case '23514': // check_violation
    case '23502': // not_null_violation
    case '22P02': // invalid_text_representation (e.g. bad enum / uuid)
      throw AppError.badRequest('The data violates a database rule', { reason: error.message });
    case '23503': // foreign_key_violation
      throw AppError.badRequest('A referenced record does not exist', { reason: error.message });
    case '23505': // unique_violation
      throw AppError.conflict('This record already exists');
    case 'P0001': // raise exception in a trigger (moderation rules)
      throw AppError.forbidden(error.message);
    default:
      throw Object.assign(new Error(`Database error: ${error.message}`), { cause: error });
  }
};
