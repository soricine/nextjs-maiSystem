

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  isBlocked: boolean;
  address: string | null;
  zipCode: string | null;
  country: string | null;
  createdAt: string;
  profilePhotoUrl: string | null;
};

export type AuthSession = {
  user: PublicUser;
  authToken: string;
  refreshToken: string;
};

export type MessageResponse = {
  message: string;
};

export type VerifyOtpResponse = {
  resetToken: string;
};

export type ApiErrorBody = {
  error: string;
  fieldErrors?: Record<string, string[]>;
};