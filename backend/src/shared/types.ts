export type AppRole = "USER" | "ADMIN";
export type AuthenticatedUser = {
  id: string;
  email: string;
  role: AppRole;
};
