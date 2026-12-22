/** UI-only adapter types, structurally aligned with contract v1.4.
 * Diệp owns the actual AuthContext and authentication implementation.
 */
export type LayoutUserProfile = {
  _id: string;
  name: string;
  email: string;
  avatarId: string | null;
  avatarUrl: string | null;
  phone: string | null;
  bio: string | null;
  city: string | null;
  area: string | null;
  role: "user" | "admin";
  isEmailVerified: boolean;
};

export type LayoutApiResult<T> =
  | { success: true; data: T; message: string }
  | {
      success: false;
      data: null;
      message: string;
      code: string;
      errors?: { field: string; message: string }[];
    };

export type LayoutAuthData = {
  accessToken: string;
  user: LayoutUserProfile;
};

export type LayoutAuthState = {
  user: LayoutUserProfile | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login(input: { email: string; password: string }): Promise<LayoutApiResult<LayoutAuthData>>;
  logout(): Promise<LayoutApiResult<null>>;
  refreshSession(): Promise<LayoutApiResult<LayoutAuthData>>;
  refreshUser(): Promise<LayoutApiResult<LayoutUserProfile>>;
};
