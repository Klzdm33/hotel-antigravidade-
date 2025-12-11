import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { Settings as SettingsIcon, Plus, Edit, Trash2, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const Settings = () => {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [hotelSettings, setHotelSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: 0,
    category: 'Bebidas',
    stock: 0
  });
  const [editProduct, setEditProduct] = useState({
    name: '',
    price: 0,
    category: '',
    stock: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    await Promise.all([fetchProducts(), fetchHotelSettings()]);
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      toast.error('Erro ao carregar produtos');
    } finally {
      setLoading(false);
    }
  };

  const fetchHotelSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings/hotel`);
      setHotelSettings(response.data);
    } catch (error) {
      console.error('Erro ao carregar configurações do hotel');
    }
  };

  const handleUpdateHotelSettings = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.patch(`${API}/settings/hotel`, hotelSettings);
      setHotelSettings(response.data);
      toast.success('Configurações atualizadas com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar configurações');
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/products`, newProduct);
      setProducts([...products, response.data]);
      setDialogOpen(false);
      setNewProduct({ name: '', price: 0, category: 'Bebidas', stock: 0 });
      toast.success('Produto criado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar produto');
    }
  };

  const handleEditProduct = async (e) => {
    e.preventDefault();
    try {
      const updateData = {};
      if (editProduct.name) updateData.name = editProduct.name;
      if (editProduct.price) updateData.price = editProduct.price;
      if (editProduct.category) updateData.category = editProduct.category;
      if (editProduct.stock !== null && editProduct.stock !== undefined) updateData.stock = editProduct.stock;

      const response = await axios.patch(`${API}/products/${selectedProduct.id}`, updateData);
      setProducts(products.map(p => p.id === selectedProduct.id ? response.data : p));
      setEditDialogOpen(false);
      setSelectedProduct(null);
      toast.success('Produto atualizado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar produto');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;

    try {
      await axios.delete(`${API}/products/${productId}`);
      setProducts(products.filter(p => p.id !== productId));
      toast.success('Produto excluído com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir produto');
    }
  };

  const openEditDialog = (product) => {
    setSelectedProduct(product);
    setEditProduct({
      name: product.name,
      price: product.price,
      category: product.category,
      stock: product.stock
    });
    setEditDialogOpen(true);
  };

  if (user?.role !== 'manager') {
    return (
      <div className="p-8">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
          <p className="text-amber-800 font-medium">Apenas gerentes têm acesso às configurações.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="text-navy-500">Carregando...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="settings-title">
          Configurações
        </h1>
        <p className="text-slate-600 mt-1">Gestão de produtos e configurações do sistema</p>
      </div>

      {/* Hotel Settings */}
      <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6 mb-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-navy-100 rounded-lg flex items-center justify-center">
            <SettingsIcon className="w-6 h-6 text-navy-500" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Informações do Hotel
            </h2>
            <p className="text-sm text-slate-600">Dados básicos da propriedade</p>
          </div>
        </div>

        {hotelSettings && (
          <form onSubmit={handleUpdateHotelSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Nome do Hotel</Label>
                <Input
                  value={hotelSettings.name}
                  onChange={(e) => setHotelSettings({ ...hotelSettings, name: e.target.value })}
                  placeholder="Hotel Exemplo"
                  data-testid="hotel-name-input"
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={hotelSettings.phone}
                  onChange={(e) => setHotelSettings({ ...hotelSettings, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  data-testid="hotel-phone-input"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={hotelSettings.email}
                  onChange={(e) => setHotelSettings({ ...hotelSettings, email: e.target.value })}
                  placeholder="contato@hotel.com"
                  data-testid="hotel-email-input"
                />
              </div>
              <div>
                <Label>CNPJ</Label>
                <Input
                  value={hotelSettings.cnpj}
                  onChange={(e) => setHotelSettings({ ...hotelSettings, cnpj: e.target.value })}
                  placeholder="00.000.000/0000-00"
                  data-testid="hotel-cnpj-input"
                />
              </div>
              <div className="md:col-span-2">
                <Label>Endereço Completo</Label>
                <Input
                  value={hotelSettings.address}
                  onChange={(e) => setHotelSettings({ ...hotelSettings, address: e.target.value })}
                  placeholder="Rua Exemplo, 123 - Bairro - Cidade/UF"
                  data-testid="hotel-address-input"
                />
              </div>
            </div>
            <Button type="submit" className="btn-primary" data-testid="save-hotel-settings-btn">
              Salvar Configurações
            </Button>
          </form>
        )}
      </div>

      <div className="flex items-center justify-between mb-6">
        <div></div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-accent" data-testid="add-product-btn">
              <Plus className="w-4 h-4 mr-2" />
              Novo Produto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Produto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <Label>Nome</Label>
                <Input
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="Refrigerante 350ml"
                  required
                  data-testid="new-product-name"
                />
              </div>
              <div>
                <Label>Preço (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: parseFloat(e.target.value) })}
                  required
                  data-testid="new-product-price"
                />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={newProduct.category} onValueChange={(value) => setNewProduct({ ...newProduct, category: value })}>
                  <SelectTrigger data-testid="new-product-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bebidas">Bebidas</SelectItem>
                    <SelectItem value="Snacks">Snacks</SelectItem>
                    <SelectItem value="Outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Estoque</Label>
                <Input
                  type="number"
                  min="0"
                  value={newProduct.stock}
                  onChange={(e) => setNewProduct({ ...newProduct, stock: parseInt(e.target.value) })}
                  required
                  data-testid="new-product-stock"
                />
              </div>
              <Button type="submit" className="w-full btn-primary" data-testid="create-product-submit">
                Cadastrar Produto
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-lg border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-navy-100 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-navy-500" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Produtos Cadastrados
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Categoria</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Preço</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Estoque</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50 transition-colors" data-testid={`product-row-${product.id}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-navy-500">{product.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-600">{product.category}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-bold text-emerald-600">R$ {product.price.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`font-medium ${product.stock === 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                      {product.stock} unidades
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => openEditDialog(product)}
                        size="sm"
                        variant="outline"
                        data-testid={`edit-product-${product.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => handleDeleteProduct(product.id)}
                        size="sm"
                        variant="destructive"
                        data-testid={`delete-product-${product.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {products.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
              <p className="text-slate-500">Nenhum produto cadastrado</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Produto</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditProduct} className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input
                value={editProduct.name}
                onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })}
                data-testid="edit-product-name"
              />
            </div>
            <div>
              <Label>Preço (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={editProduct.price}
                onChange={(e) => setEditProduct({ ...editProduct, price: parseFloat(e.target.value) })}
                data-testid="edit-product-price"
              />
            </div>
            <div>
              <Label>Categoria</Label>
              <Select value={editProduct.category} onValueChange={(value) => setEditProduct({ ...editProduct, category: value })}>
                <SelectTrigger data-testid="edit-product-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bebidas">Bebidas</SelectItem>
                  <SelectItem value="Snacks">Snacks</SelectItem>
                  <SelectItem value="Outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Estoque</Label>
              <Input
                type="number"
                min="0"
                value={editProduct.stock}
                onChange={(e) => setEditProduct({ ...editProduct, stock: parseInt(e.target.value) })}
                data-testid="edit-product-stock"
              />
            </div>
            <Button type="submit" className="w-full btn-primary" data-testid="update-product-submit">
              Atualizar Produto
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Settings;