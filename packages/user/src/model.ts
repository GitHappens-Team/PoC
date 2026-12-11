import type { JwtPayload, User } from "@supabase/supabase-js";

export type SonarUser = {
  internal: {
    user: User;
    claims: JwtPayload;
  };
};

/** An object that can provide claims and user data (supabase's) for a specific user */
export interface WithSupabaseUser {
  getClaims: () => JwtPayload;
  getSupabaseUser: () => User;
}

/** An object that contains an user and provides methods about him */
export interface DecoratedSonarUser extends WithSupabaseUser {
  data: SonarUser;
  getDto: () => SonarUser;
}

/** Enriches a plain user DTO with methods */
export function decorateUser(user: SonarUser): DecoratedSonarUser {
  return {
    data: user,
    getClaims: () => user.internal.claims,
    getSupabaseUser: () => user.internal.user,
    getDto: () => user,
  };
}
