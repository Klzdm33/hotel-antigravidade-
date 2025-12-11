import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { FileText, Download, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const Reports = () => {
  const [dailyReport, setDailyReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDailyReport();
    fetchMonthlyReport();
  }, []);

  const fetchDailyReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/daily`, {
        params: { date: selectedDate }
      });
      setDailyReport(response.data);
    } catch (error) {
      toast.error('Erro ao carregar relatório diário');
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/monthly`, {
        params: { year: selectedYear, month: selectedMonth }
      });
      setMonthlyReport(response.data);
    } catch (error) {
      toast.error('Erro ao carregar relatório mensal');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (type) => {
    try {
      const response = await axios.get(`${API}/reports/export`, {
        params: { report_type: type },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}_report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Relatório exportado com sucesso!');
    } catch (error) {
      toast.error('Erro ao exportar relatório');
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="reports-title">
          Relatórios
        </h1>
        <p className="text-slate-600 mt-1">Análise de desempenho e exportação de dados</p>
      </div>

      <Tabs defaultValue="daily" className="space-y-6">
        <TabsList>
          <TabsTrigger value="daily" data-testid="tab-daily">Diário</TabsTrigger>
          <TabsTrigger value="monthly" data-testid="tab-monthly">Mensal</TabsTrigger>
          <TabsTrigger value="export" data-testid="tab-export">Exportar</TabsTrigger>
        </TabsList>

        <TabsContent value="daily" className="space-y-6">
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                Relatório Diário
              </h2>
              <div className="flex items-center gap-4">
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-auto"
                  data-testid="daily-date-input"
                />
                <Button onClick={fetchDailyReport} disabled={loading} data-testid="fetch-daily-btn">
                  Buscar
                </Button>
              </div>
            </div>

            {dailyReport && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Total de Hóspedes</p>
                  <p className="text-3xl font-bold text-navy-500" data-testid="daily-total-guests">{dailyReport.total_guests}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Receita de Quartos</p>
                  <p className="text-3xl font-bold text-emerald-600" data-testid="daily-room-revenue">R$ {dailyReport.room_revenue.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Receita de Vendas</p>
                  <p className="text-3xl font-bold text-blue-600" data-testid="daily-sales-revenue">R$ {dailyReport.sales_revenue.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-gold-50 rounded-lg border border-gold-200">
                  <p className="text-sm text-gold-700 uppercase tracking-wide mb-1 font-bold">Receita Total</p>
                  <p className="text-3xl font-bold text-gold-600" data-testid="daily-total-revenue">R$ {dailyReport.total_revenue.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 md:col-span-2">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Taxa de Ocupação</p>
                  <p className="text-3xl font-bold text-purple-600" data-testid="daily-occupancy">{dailyReport.occupancy_rate}%</p>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-6">
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                Relatório Mensal
              </h2>
              <div className="flex items-center gap-4">
                <Input
                  type="number"
                  min="1"
                  max="12"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="w-24"
                  placeholder="Mês"
                  data-testid="monthly-month-input"
                />
                <Input
                  type="number"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="w-28"
                  placeholder="Ano"
                  data-testid="monthly-year-input"
                />
                <Button onClick={fetchMonthlyReport} disabled={loading} data-testid="fetch-monthly-btn">
                  Buscar
                </Button>
              </div>
            </div>

            {monthlyReport && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Total de Hóspedes</p>
                  <p className="text-3xl font-bold text-navy-500" data-testid="monthly-total-guests">{monthlyReport.total_guests}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Total de Reservas</p>
                  <p className="text-3xl font-bold text-blue-600" data-testid="monthly-total-bookings">{monthlyReport.total_bookings}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Ocupação Média</p>
                  <p className="text-3xl font-bold text-purple-600" data-testid="monthly-avg-occupancy">{monthlyReport.average_occupancy.toFixed(1)}%</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Receita de Quartos</p>
                  <p className="text-3xl font-bold text-emerald-600" data-testid="monthly-room-revenue">R$ {monthlyReport.room_revenue.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600 uppercase tracking-wide mb-1">Receita de Vendas</p>
                  <p className="text-3xl font-bold text-blue-600" data-testid="monthly-sales-revenue">R$ {monthlyReport.sales_revenue.toFixed(2)}</p>
                </div>
                <div className="p-4 bg-gold-50 rounded-lg border border-gold-200">
                  <p className="text-sm text-gold-700 uppercase tracking-wide mb-1 font-bold">Receita Total</p>
                  <p className="text-3xl font-bold text-gold-600" data-testid="monthly-total-revenue">R$ {monthlyReport.total_revenue.toFixed(2)}</p>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight mb-6">
              Exportar Dados
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-600" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-500">Relatório de Reservas</h3>
                    <p className="text-sm text-slate-600">Todas as reservas do sistema</p>
                  </div>
                </div>
                <Button
                  onClick={() => handleExport('bookings')}
                  className="w-full"
                  variant="outline"
                  data-testid="export-bookings-btn"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>
              <div className="p-6 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-500">Relatório de Vendas</h3>
                    <p className="text-sm text-slate-600">Todas as vendas internas</p>
                  </div>
                </div>
                <Button
                  onClick={() => handleExport('sales')}
                  className="w-full"
                  variant="outline"
                  data-testid="export-sales-btn"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;