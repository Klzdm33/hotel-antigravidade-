import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { ShoppingCart, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';

const Sales = () => {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, salesRes] = await Promise.all([
        axios.get(`${API}/products`),
        axios.get(`${API}/products/sales`)
      ]);
      setProducts(productsRes.data);
      setSales(salesRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    }
  };

  const handleSale = async (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      toast.error('Selecione um produto');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/products/sales`, {
        product_id: selectedProduct,
        quantity: quantity
      });
      toast.success('Venda registrada com sucesso!');
      setSelectedProduct('');
      setQuantity(1);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar venda');
    } finally {
      setLoading(false);
    }
  };

  const selectedProductData = products.find(p => p.id === selectedProduct);
  const todayTotal = sales
    .filter(s => new Date(s.timestamp).toDateString() === new Date().toDateString())
    .reduce((sum, s) => sum + s.total, 0);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="sales-title">
          Vendas
        </h1>
        <p className="text-slate-600 mt-1">Registro de vendas internas (bar/snacks)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sales Form */}
        <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <Plus className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Nova Venda
            </h2>
          </div>

          <form onSubmit={handleSale} className="space-y-6">
            <div>
              <Label>Produto</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger data-testid="select-product">
                  <SelectValue placeholder="Selecione o produto" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id} disabled={product.stock === 0}>
                      {product.name} - R$ {product.price.toFixed(2)} (Estoque: {product.stock})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedProductData && (
                <div className="mt-2 p-3 bg-slate-50 rounded-md text-sm">
                  <p className="text-slate-600"><strong>Categoria:</strong> {selectedProductData.category}</p>
                  <p className="text-slate-600"><strong>Preço unitário:</strong> R$ {selectedProductData.price.toFixed(2)}</p>
                  <p className="text-slate-600"><strong>Estoque:</strong> {selectedProductData.stock} unidades</p>
                </div>
              )}
            </div>

            <div>
              <Label>Quantidade</Label>
              <Input
                type="number"
                min="1"
                max={selectedProductData?.stock || 1}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                data-testid="quantity-input"
                required
              />
            </div>

            {selectedProductData && (
              <div className="p-4 bg-navy-50 rounded-lg border border-navy-200">
                <p className="text-sm text-slate-600 mb-1">Total da venda</p>
                <p className="text-2xl font-bold text-navy-500">
                  R$ {(selectedProductData.price * quantity).toFixed(2)}
                </p>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || !selectedProduct}
              className="w-full btn-primary"
              data-testid="sale-submit-btn"
            >
              {loading ? 'Processando...' : 'Registrar Venda'}
            </Button>
          </form>
        </div>

        {/* Sales Summary */}
        <div>
          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6 mb-6">
            <h3 className="font-roboto-condensed text-xl font-bold text-navy-500 uppercase tracking-tight mb-4">
              Resumo de Hoje
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total de Vendas</p>
                <p className="text-3xl font-bold text-emerald-600" data-testid="today-sales-total">
                  R$ {todayTotal.toFixed(2)}
                </p>
              </div>
              <div className="w-16 h-16 bg-emerald-100 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-8 h-8 text-emerald-600" strokeWidth={1.5} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
            <h3 className="font-roboto-condensed text-xl font-bold text-navy-500 uppercase tracking-tight mb-4">
              Últimas Vendas
            </h3>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {sales.slice(0, 10).map((sale) => (
                <div
                  key={sale.id}
                  className="p-3 bg-slate-50 rounded-lg border border-slate-200"
                  data-testid={`sale-item-${sale.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-navy-500">{sale.product_name}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {sale.quantity}x R$ {sale.unit_price.toFixed(2)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(sale.timestamp).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div className="font-bold text-emerald-600">
                      R$ {sale.total.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}

              {sales.length === 0 && (
                <div className="text-center py-8">
                  <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
                  <p className="text-slate-500">Nenhuma venda registrada</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sales;