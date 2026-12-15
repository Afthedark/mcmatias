import { axiosClient } from '@/shared/api/axiosClient';
import type {
  LoginCredentials,
  TokenResponse,
  UserProfile,
} from '@/features/auth/types/auth.types';

export const authApi = {
  async login(credentials: LoginCredentials): Promise<TokenResponse> {
    const { data } = await axiosClient.post<TokenResponse>(
      '/token/',
      credentials,
    );
    return data;
  },

  async getProfile(): Promise<UserProfile> {
    const { data } = await axiosClient.get<UserProfile>('/perfil/');
    return data;
  },
};
