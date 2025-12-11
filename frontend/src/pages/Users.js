import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { Users as UsersIcon, Plus, Edit, Trash2, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newUser, setNewUser] = useState({
    email: '',
    name: '',
    password: '',
    role: 'receptionist'
  });
  const [editUser, setEditUser] = useState({
    name: '',
    email: '',
    is_active: true
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/auth/register`, newUser);
      setDialogOpen(false);
      setNewUser({ email: '', name: '', password: '', role: 'receptionist' });
      toast.success('Usuário criado com sucesso!');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar usuário');
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`${API}/users/${selectedUser.id}`, editUser);
      setEditDialogOpen(false);
      setSelectedUser(null);
      toast.success('Usuário atualizado com sucesso!');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar usuário');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Tem certeza que deseja excluir este usuário?')) return;

    try {
      await axios.delete(`${API}/users/${userId}`);
      toast.success('Usuário excluído com sucesso!');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir usuário');
    }
  };

  const openEditDialog = (user) => {
    setSelectedUser(user);
    setEditUser({
      name: user.name,
      email: user.email,
      is_active: user.is_active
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
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="users-title">
            Usuários
          </h1>
          <p className="text-slate-600 mt-1">Gerenciar funcionários do hotel</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-600 hover:to-gold-700 text-navy-700 font-bold shadow-lg" data-testid="add-user-btn">
              <Plus className="w-4 h-4 mr-2" />
              Novo Funcionário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Funcionário</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <Label>Nome Completo</Label>
                <Input
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="João Silva"
                  required
                  data-testid="new-user-name"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="joao@hotel.com"
                  required
                  data-testid="new-user-email"
                />
              </div>
              <div>
                <Label>Senha</Label>
                <Input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  data-testid="new-user-password"
                />
              </div>
              <div>
                <Label>Função</Label>
                <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                  <SelectTrigger data-testid="new-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="receptionist">Recepcionista</SelectItem>
                    <SelectItem value="manager">Gerente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full btn-primary" data-testid="create-user-submit">
                Criar Usuário
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-navy-100 to-navy-200 rounded-lg flex items-center justify-center">
              <UsersIcon className="w-6 h-6 text-navy-500" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Funcionários Cadastrados
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Função</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-navy-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors" data-testid={`user-row-${user.id}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-navy-500">{user.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-600">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                      user.role === 'manager' 
                        ? 'bg-gold-100 text-gold-700 border border-gold-300' 
                        : 'bg-blue-100 text-blue-700 border border-blue-300'
                    }`}>
                      {user.role === 'manager' ? 'Gerente' : 'Recepcionista'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                      user.is_active 
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' 
                        : 'bg-rose-100 text-rose-700 border border-rose-300'
                    }`}>
                      {user.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => openEditDialog(user)}
                        size="sm"
                        variant="outline"
                        data-testid={`edit-user-${user.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => handleDeleteUser(user.id)}
                        size="sm"
                        variant="destructive"
                        data-testid={`delete-user-${user.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {users.length === 0 && (
            <div className="text-center py-12">
              <UsersIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
              <p className="text-slate-500">Nenhum funcionário cadastrado</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditUser} className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input
                value={editUser.name}
                onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
                data-testid="edit-user-name"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={editUser.email}
                onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                data-testid="edit-user-email"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Usuário Ativo</Label>
              <Switch
                checked={editUser.is_active}
                onCheckedChange={(checked) => setEditUser({ ...editUser, is_active: checked })}
                data-testid="edit-user-active"
              />
            </div>
            <Button type="submit" className="w-full btn-primary" data-testid="update-user-submit">
              Atualizar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Users;