import type { UserProfile } from '@/features/auth/types/auth.types';
import type {
  SucursalDetail,
  UpdateProfilePayload,
  UpdateSucursalPayload,
} from '@/features/profile/types/profile.types';
import { axiosClient } from '@/shared/api/axiosClient';

export const profileApi = {
  async getProfile(): Promise<UserProfile> {
    const { data } = await axiosClient.get<UserProfile>('/perfil/');
    return data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const { data } = await axiosClient.patch<UserProfile>('/perfil/', payload);
    return data;
  },

  async getSucursal(idSucursal: number): Promise<SucursalDetail> {
    const { data } = await axiosClient.get<SucursalDetail>(
      `/sucursales/${idSucursal}/`,
    );
    return data;
  },

  async updateSucursal(
    idSucursal: number,
    payload: UpdateSucursalPayload,
  ): Promise<SucursalDetail> {
    const { data } = await axiosClient.patch<SucursalDetail>(
      `/sucursales/${idSucursal}/`,
      payload,
    );
    return data;
  },
};
