import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { Users, Plus, Search, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const Guests = () => {
  const { user } = useContext(AuthContext);
  const [guests, setGuests] = useState([]);
  const [filteredGuests, setFilteredGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [newGuest, setNewGuest] = useState({
    name: '',
    phone: '',
    cpf: '',
    email: ''
  });
  const [editGuest, setEditGuest] = useState({
    name: '',
    phone: '',
    cpf: '',
    email: ''
  });

  useEffect(() => {
    fetchGuests();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = guests.filter(guest =>
        guest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        guest.cpf.includes(searchTerm) ||
        guest.phone.includes(searchTerm)
      );
      setFilteredGuests(filtered);
    } else {
      setFilteredGuests(guests);
    }
  }, [searchTerm, guests]);

  const fetchGuests = async () => {
    try {
      const response = await axios.get(`${API}/guests`);
      setGuests(response.data);
      setFilteredGuests(response.data);
    } catch (error) {
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGuest = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/guests`, newGuest);
      setGuests([response.data, ...guests]);
      setDialogOpen(false);
      setNewGuest({ name: '', phone: '', cpf: '', email: '' });
      toast.success('Cliente cadastrado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar cliente');
    }
  };

  const handleEditGuest = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.patch(`${API}/guests/${selectedGuest.id}`, editGuest);
      setGuests(guests.map(g => g.id === selectedGuest.id ? response.data : g));
      setEditDialogOpen(false);
      setSelectedGuest(null);
      toast.success('Cliente atualizado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar cliente');
    }
  };

  const handleDeleteGuest = async (guestId) => {
    if (!window.confirm('Tem certeza que deseja excluir este cliente?')) return;

    try {
      await axios.delete(`${API}/guests/${guestId}`);
      setGuests(guests.filter(g => g.id !== guestId));
      toast.success('Cliente excluído com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir cliente');
    }
  };

  const openEditDialog = (guest) => {
    setSelectedGuest(guest);
    setEditGuest({
      name: guest.name,
      phone: guest.phone,
      cpf: guest.cpf,
      email: guest.email || ''
    });
    setEditDialogOpen(true);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="text-navy-500">Carregando...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="guests-title">
            Clientes
          </h1>
          <p className="text-slate-600 mt-1">Cadastro e gestão de hóspedes</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-accent" data-testid="add-guest-btn">
              <Plus className="w-4 h-4 mr-2" />
              Novo Cliente
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateGuest} className="space-y-4">
              <div>
                <Label>Nome Completo</Label>
                <Input
                  value={newGuest.name}
                  onChange={(e) => setNewGuest({ ...newGuest, name: e.target.value })}
                  placeholder="João da Silva"
                  required
                  data-testid="new-guest-name"
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={newGuest.phone}
                  onChange={(e) => setNewGuest({ ...newGuest, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  required
                  data-testid="new-guest-phone"
                />
              </div>
              <div>
                <Label>CPF</Label>
                <Input
                  value={newGuest.cpf}
                  onChange={(e) => setNewGuest({ ...newGuest, cpf: e.target.value })}
                  placeholder="000.000.000-00"
                  required
                  data-testid="new-guest-cpf"
                />
              </div>
              <div>
                <Label>Email (opcional)</Label>
                <Input
                  type="email"
                  value={newGuest.email}
                  onChange={(e) => setNewGuest({ ...newGuest, email: e.target.value })}
                  placeholder="joao@email.com"
                  data-testid="new-guest-email"
                />
              </div>
              <Button type="submit" className="w-full btn-primary" data-testid="create-guest-submit">
                Cadastrar Cliente
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.5} />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, CPF ou telefone..."
            className="pl-10"
            data-testid="search-guest-input"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Telefone</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">CPF</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Email</th>
              {user?.role === 'manager' && (
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Ações</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredGuests.map((guest) => (
              <tr key={guest.id} className="hover:bg-slate-50 transition-colors" data-testid={`guest-row-${guest.id}`}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-navy-500">{guest.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-600">{guest.phone}</td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-600">{guest.cpf}</td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-600">{guest.email || '-'}</td>
                {user?.role === 'manager' && (
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => openEditDialog(guest)}
                        size="sm"
                        variant="outline"
                        data-testid={`edit-guest-${guest.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => handleDeleteGuest(guest.id)}
                        size="sm"
                        variant="destructive"
                        data-testid={`delete-guest-${guest.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {filteredGuests.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
            <p className="text-slate-500">{searchTerm ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}</p>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditGuest} className="space-y-4">
            <div>
              <Label>Nome Completo</Label>
              <Input
                value={editGuest.name}
                onChange={(e) => setEditGuest({ ...editGuest, name: e.target.value })}
                data-testid="edit-guest-name"
              />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input
                value={editGuest.phone}
                onChange={(e) => setEditGuest({ ...editGuest, phone: e.target.value })}
                data-testid="edit-guest-phone"
              />
            </div>
            <div>
              <Label>CPF</Label>
              <Input
                value={editGuest.cpf}
                onChange={(e) => setEditGuest({ ...editGuest, cpf: e.target.value })}
                data-testid="edit-guest-cpf"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={editGuest.email}
                onChange={(e) => setEditGuest({ ...editGuest, email: e.target.value })}
                data-testid="edit-guest-email"
              />
            </div>
            <Button type="submit" className="w-full btn-primary" data-testid="update-guest-submit">
              Atualizar Cliente
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Guests;