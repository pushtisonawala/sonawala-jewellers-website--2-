export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
  }
}
export const notFound = (what: string) => new AppError("NOT_FOUND", `${what} was not found.`, 404);
export const forbidden = () => new AppError("FORBIDDEN", "You do not have permission to do this.", 403);
export const unauthenticated = () => new AppError("UNAUTHENTICATED", "Please sign in to continue.", 401);
