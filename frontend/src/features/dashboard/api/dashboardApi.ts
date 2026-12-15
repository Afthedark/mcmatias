import { axiosClient } from '@/shared/api/axiosClient';
import type { PaginatedResponse } from '@/shared/types/api.types';
import type {
  DashboardData,
  ServicioTecnicoItem,
  VentaItem,
} from '@/features/dashboard/types/dashboard.types';

export const dashboardApi = {
  async fetchSummary(): Promise<DashboardData> {
    const [ventasRes, productosRes, clientesRes, serviciosRes] =
      await Promise.all([
        axiosClient.get<PaginatedResponse<VentaItem>>('/ventas/'),
        axiosClient.get<PaginatedResponse<unknown>>('/productos/'),
        axiosClient.get<PaginatedResponse<unknown>>('/clientes/'),
        axiosClient.get<PaginatedResponse<ServicioTecnicoItem>>(
          '/servicios_tecnicos/',
        ),
      ]);

    const ventas = ventasRes.data.results ?? [];
    const servicios = serviciosRes.data.results ?? [];

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const ventasMes = ventas.filter((v) => {
      if (v.estado === 'Anulada') return false;
      return new Date(v.fecha_venta) >= startOfMonth;
    });

    const ventasMesMonto = ventasMes.reduce(
      (acc, v) => acc + Number(v.total_venta || 0),
      0,
    );

    return {
      kpis: {
        ventasMesCantidad: ventasMes.length,
        ventasMesMonto,
        totalProductos: productosRes.data.count ?? 0,
        totalClientes: clientesRes.data.count ?? 0,
        totalServicios: serviciosRes.data.count ?? 0,
      },
      ventas,
      servicios,
    };
  },
};
