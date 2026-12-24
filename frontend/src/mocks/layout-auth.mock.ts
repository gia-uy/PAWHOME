/** Dev/test fixture only. Never import into the production AuthProvider.
 * Gives Uy representative UI states without creating real accounts or sessions.
 */
import type {
  LayoutApiResult,
  LayoutAuthData,
  LayoutAuthState,
  LayoutUserProfile,
} from "../components/layout/layoutAuth.types";

export type MockLayoutAuthVariant = "guest" | "user" | "admin" | "loading" | "error";

function success<T>(data: T): LayoutApiResult<T> {
  return { success: true, data, message: "Mock: thành công." };
}

function failure<T>(): LayoutApiResult<T> {
  return { success: false, data: null, code: "INVALID_TOKEN", message: "Mock: không có phiên hợp lệ." };
}

function fixtureUser(role: "user" | "admin"): LayoutUserProfile {
  return {
    _id: role === "user" ? "100000000000000000000001" : "1000000000000000000000ff",
    name: role === "admin" ? "Quản trị viên thử nghiệm" : "Ngọc Anh",
    email: role === "admin" ? "admin@example.test" : "user@example.test",
    avatarId: null,
    avatarUrl: null,
    phone: null,
    bio: null,
    city: null,
    area: null,
    role,
    isEmailVerified: true,
  };
}

export function createMockLayoutAuth(variant: MockLayoutAuthVariant): LayoutAuthState {
  const user = variant === "user" || variant === "admin" ? fixtureUser(variant) : null;
  const authData: LayoutAuthData | null = user
    ? { accessToken: "mock-layout-token-not-for-api", user }
    : null;

  // Fixed fixture snapshot. A host test may select a different variant to
  // simulate transitions. These functions do not authenticate or issue tokens.
  return {
    user,
    accessToken: authData?.accessToken ?? null,
    isAuthenticated: user !== null,
    isLoading: variant === "loading",
    async login() {
      return authData ? success(authData) : failure<LayoutAuthData>();
    },
    async logout() {
      return variant === "error" ? failure<null>() : success(null);
    },
    async refreshSession() {
      return authData ? success(authData) : failure<LayoutAuthData>();
    },
    async refreshUser() {
      return user ? success(user) : failure<LayoutUserProfile>();
    },
  };
}

export const mockChatNotifications = {
  empty: { unreadCount: 0 },
  unread: { unreadCount: 3 },
  overflow: { unreadCount: 100 },
};
