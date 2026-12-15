import { useCallback, useEffect, useState } from 'react';
import { dashboardApi } from '@/features/dashboard/api/dashboardApi';
import type {
  ChartViewMode,
  DashboardData,
} from '@/features/dashboard/types/dashboard.types';
import { showToast } from '@/shared/utils/alerts';

const EMPTY_DASHBOARD: DashboardData = {
  kpis: {
    ventasMesCantidad: 0,
    ventasMesMonto: 0,
    totalProductos: 0,
    totalClientes: 0,
    totalServicios: 0,
  },
  ventas: [],
  servicios: [],
};

export function useDashboard() {
  const [data, setData] = useState<DashboardData>(EMPTY_DASHBOARD);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState<ChartViewMode>('day');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const summary = await dashboardApi.fetchSummary();
      setData(summary);
    } catch {
      showToast('Error al cargar los datos del dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return {
    data,
    loading,
    chartView,
    setChartView,
    reload: loadData,
  };
}
