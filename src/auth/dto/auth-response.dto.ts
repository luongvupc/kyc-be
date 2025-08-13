export class AuthResponseDto {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
  user: {
    id: number;
    email: string;
    role: string;
  };
}

export class RefreshResponseDto {
  access_token: string;
  expires_in: number;
  token_type: string;
  user: {
    id: number;
    email: string;
    role: string;
  };
}

export class LogoutResponseDto {
  message: string;
}
