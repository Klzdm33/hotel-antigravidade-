import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { FileText, Download, TrendingUp, Calendar, DollarSign, Users, Bed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const StatBox = ({ icon: Icon, label, value, color, subtitle }) => (
  <div className={`p-6 bg-white rounded-lg border border-slate-200 shadow-sm`}>
    <div className="flex items-start justify-between mb-3">
      <div className="flex-1">
        <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">{label}</p>
        <p className={`text-3xl font-bold ${color}`}>{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-lg ${color.replace('text', 'bg').replace('-600', '-100')} flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${color}`} strokeWidth={1.5} />
      </div>
    </div>
  </div>
);

const ReportsNew = () => {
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
      link.setAttribute('download', `${type}_report_${new Date().toISOString().split('T')[0]}.csv`);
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
        <p className="text-slate-600 mt-1">Análise detalhada de desempenho e receitas</p>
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
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                    Relatório Diário
                  </h2>
                  <p className="text-sm text-slate-600">Desempenho do dia selecionado</p>
                </div>
              </div>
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
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <StatBox
                    icon={Users}
                    label="Total de Hóspedes"
                    value={dailyReport.total_guests}
                    color="text-blue-600"
                  />
                  <StatBox
                    icon={Bed}
                    label="Taxa de Ocupação"
                    value={`${dailyReport.occupancy_rate}%`}
                    color="text-purple-600"
                  />
                  <StatBox
                    icon={DollarSign}
                    label="Receita de Quartos"
                    value={`R$ ${dailyReport.room_revenue.toFixed(2)}`}
                    color="text-emerald-600"
                  />
                  <StatBox
                    icon={TrendingUp}
                    label="Receita de Vendas"
                    value={`R$ ${dailyReport.sales_revenue.toFixed(2)}`}
                    color="text-cyan-600"
                  />
                </div>

                <div className="bg-gradient-to-r from-gold-50 to-gold-100 rounded-lg p-6 border-2 border-gold-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-gold-700 uppercase tracking-wider mb-1">
                        Receita Total do Dia
                      </p>
                      <p className="text-4xl font-black text-gold-600">
                        R$ {dailyReport.total_revenue.toFixed(2)}
                      </p>
                      <p className="text-xs text-gold-600 mt-2">
                        Quartos: R$ {dailyReport.room_revenue.toFixed(2)} + Vendas: R$ {dailyReport.sales_revenue.toFixed(2)}
                      </p>
                    </div>
                    <div className="w-16 h-16 bg-gold-500 rounded-full flex items-center justify-center">
                      <DollarSign className="w-8 h-8 text-white" strokeWidth={2.5} />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-6">
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-purple-600" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                    Relatório Mensal
                  </h2>
                  <p className="text-sm text-slate-600">Análise consolidada do mês</p>
                </div>
              </div>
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
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <StatBox
                    icon={Users}
                    label="Total de Hóspedes"
                    value={monthlyReport.total_guests}
                    color="text-blue-600"
                    subtitle={`${monthlyReport.total_bookings} reservas`}
                  />
                  <StatBox
                    icon={Bed}
                    label="Ocupação Média"
                    value={`${monthlyReport.average_occupancy.toFixed(1)}%`}
                    color="text-purple-600"
                  />
                  <StatBox
                    icon={DollarSign}
                    label="Receita de Quartos"
                    value={`R$ ${monthlyReport.room_revenue.toFixed(2)}`}
                    color="text-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <StatBox
                    icon={TrendingUp}
                    label="Receita de Vendas"
                    value={`R$ ${monthlyReport.sales_revenue.toFixed(2)}`}
                    color="text-cyan-600"
                  />
                  <div className="bg-gradient-to-r from-gold-50 to-gold-100 rounded-lg p-6 border-2 border-gold-300">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-bold text-gold-700 uppercase tracking-wider mb-1">
                          Receita Total Mensal
                        </p>
                        <p className="text-3xl font-black text-gold-600">
                          R$ {monthlyReport.total_revenue.toFixed(2)}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-gold-500 rounded-full flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-white" strokeWidth={2.5} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
                  <h3 className="font-bold text-navy-500 mb-4">Análise Detalhada</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex justify-between items-center py-2 border-b border-slate-200">
                      <span className="text-slate-600">Ticket Médio por Hóspede:</span>
                      <span className="font-bold text-navy-500">
                        R$ {monthlyReport.total_guests > 0 ? (monthlyReport.total_revenue / monthlyReport.total_guests).toFixed(2) : '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-slate-200">
                      <span className="text-slate-600">Receita Média por Reserva:</span>
                      <span className="font-bold text-navy-500">
                        R$ {monthlyReport.total_bookings > 0 ? (monthlyReport.room_revenue / monthlyReport.total_bookings).toFixed(2) : '0.00'}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight mb-6">
              Exportar Dados
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-slate-50 rounded-lg border border-slate-200 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-600" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-500">Relatório de Reservas</h3>
                    <p className="text-sm text-slate-600">Histórico completo de check-ins e check-outs</p>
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
              <div className="p-6 bg-slate-50 rounded-lg border border-slate-200 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-500">Relatório de Vendas</h3>
                    <p className="text-sm text-slate-600">Todas as vendas internas registradas</p>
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

export default ReportsNew;
