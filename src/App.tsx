/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, 
  Package, 
  Users, 
  Receipt, 
  Settings, 
  Home, 
  ChevronRight,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Bell,
  Cpu,
  ShoppingCart,
  MessageSquare,
  Sparkles,
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  Check,
  Gift,
  AlertCircle,
  Monitor,
  Copy,
  X,
  PlusCircle,
  ChevronLeft,
  Layout,
  HardDrive,
  Gamepad2,
  Snowflake,
  Wind,
  Mouse,
  Keyboard,
  Zap,
  Plug,
  Scale,
  Car,
  DollarSign,
  History,
  FileText,
  ClipboardCheck,
  Filter,
  Users2
} from 'lucide-react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const genAI = process.env.GEMINI_API_KEY 
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) 
  : null;



export default function App() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab ] = useState('home');
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [dashboardPeriod, setDashboardPeriod] = useState('month');

  // Search & Navigation Stats
  const [commandSearch, setCommandSearch] = useState('');
  const [showCommandResults, setShowCommandResults] = useState(false);
  const [isQuickOpsOpen, setIsQuickOpsOpen] = useState(false);
  const [inventorySubTab, setInventorySubTab] = useState<string | null>(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);

  const commands = [
    { id: 'pos', label: 'Vendas (Pinte e Venda)', icon: ShoppingCart, keywords: ['venda', 'pos', 'vender', 'pdv', 'ven'] },
    { id: 'sales', label: 'Vendas Relatório (Histórico)', icon: BarChart3, keywords: ['vendas', 'relatorio', 'historico', 'ven'] },
    { id: 'finance', label: 'Vendas Total (Financeiro)', icon: Receipt, keywords: ['vendas', 'financeiro', 'total', 'dre', 'ven'] },
    { id: 'inventory', label: 'Gerenciar Estoque', icon: Package, keywords: ['estoque', 'produtos', 'itens'] },
    { id: 'inventory_entry', label: 'Cadastro de Item (Entrada de Nota)', icon: PlusCircle, keywords: ['cadastro', 'item', 'entrada', 'estoque', 'nota'] },
    { id: 'customers', label: 'Listagem de Clientes', icon: Users, keywords: ['clientes', 'pessoas'] },
    { id: 'customers_new', label: 'Cadastrar Novo Cliente', icon: PlusCircle, keywords: ['cadastro', 'cliente', 'novo'] },
    { id: 'pos_sales', label: 'Pós Vendas (Acertos)', icon: Scale, keywords: ['acerto', 'pos', 'venda', 'socios', 'divisao'] },
    { id: 'builds', label: 'Montagem de PC (Monte o Seu)', icon: Cpu, keywords: ['montagem', 'pc', 'build', 'montar'] },
    { id: 'settings', label: 'Configurações', icon: Settings, keywords: ['configuracoes', 'ajustes'] },
  ];

  const filteredCommands = commandSearch.trim().length > 0 
    ? commands.filter(c => 
        c.label.toLowerCase().includes(commandSearch.toLowerCase()) || 
        c.keywords.some(k => k.toLowerCase().includes(commandSearch.toLowerCase()))
      )
    : [];

  const handleCommand = (cmdId: string) => {
    setCommandSearch('');
    setShowCommandResults(false);
    
    if (cmdId === 'inventory_entry') {
      setActiveTab('inventory');
      setInventorySubTab('Entrada de Nota');
    } else if (cmdId === 'customers_new') {
      setActiveTab('customers');
      setCustomerModalOpen(true);
    } else {
      setActiveTab(cmdId);
    }
  };

  useEffect(() => {
    // Carregar dados iniciais
    fetch(`/api/dashboard/summary?period=${dashboardPeriod}`)
      .then(res => res.json())
      .then(data => setSummary(data));

    fetch('/api/inventory/products')
      .then(res => res.json())
      .then(data => setProducts(data));
  }, [dashboardPeriod]);

  const menuItems = [
    { id: 'home', label: 'Dashboard', icon: Home, permission: 'home' },
    { id: 'pos', label: 'Nova Venda', icon: ShoppingCart, permission: 'pos' },
    { id: 'pos_sales', label: 'Pós Vendas', icon: Scale, permission: 'pos_sales' },
    { id: 'inventory', label: 'Estoque', icon: Package, permission: 'inventory' },
    { id: 'customers', label: 'Clientes', icon: Users, permission: 'customers' },
    { id: 'builds', label: 'Montagem PC', icon: Cpu, permission: 'builds' },
    { id: 'sales', label: 'Vendas Detalhadas', icon: BarChart3, permission: 'sales' },
    { id: 'finance', label: 'Financeiro', icon: Receipt, permission: 'finance' },
    { id: 'settings', label: 'Configurações', icon: Settings, permission: 'settings' },
  ];

  const visibleMenuItems = user?.role === 'admin' 
    ? menuItems 
    : menuItems.filter(item => user?.permissions?.all || user?.permissions?.[item.permission]);

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  return (
    <div className="flex h-screen bg-[#FBFBFE] text-[#1D1D1F] font-sans selection:bg-blue-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-[#EDEDF2] bg-white flex flex-col z-20">
        <div className="p-8 flex items-center gap-4">
          <div className="relative group/logo">
             <div className="absolute -inset-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl blur-xl opacity-20 group-hover/logo:opacity-40 transition-opacity duration-500"></div>
             <div className="relative w-12 h-12 bg-gradient-to-br from-[#4F46E5] to-[#2563EB] rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/20 ring-1 ring-white/10 overflow-hidden group-hover/logo:scale-105 transition-transform duration-300">
                <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-8 h-8">
                  <path d="M10 10H30C32.2091 10 34 11.7909 34 14V16C34 18.2091 32.2091 20 30 20H10V10Z" fill="white" />
                  <path d="M10 20H26C28.2091 20 30 21.7909 30 24V26C30 28.2091 28.2091 30 26 30H10V20Z" fill="white" fillOpacity="0.75" />
                  <path d="M10 30H22C24.2091 30 26 31.7909 26 34V34C26 36.2091 24.2091 38 22 38H10V30Z" fill="white" fillOpacity="0.5" />
                  <rect x="6" y="10" width="4" height="28" fill="white" />
                </svg>
                {/* Glossy overlay */}
                <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none"></div>
             </div>
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tighter leading-none italic uppercase text-gray-900">Double</h1>
            <p className="text-[9px] text-[#2563EB] font-black uppercase tracking-[0.25em] mt-1.5 flex items-center gap-1.5">
               <span className="w-1 h-1 bg-blue-600 rounded-full animate-pulse shadow-[0_0_8px_rgba(37,99,235,0.6)]"></span>
               Tecnologia
            </p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {visibleMenuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all group",
                activeTab === item.id 
                  ? "bg-black text-white shadow-xl shadow-black/10 scale-[1.02]" 
                  : "text-[#6B6B7B] hover:bg-[#F0F2F7] hover:text-black"
              )}
            >
              <item.icon size={18} className={cn("transition-transform", activeTab === item.id ? "scale-110" : "group-hover:scale-110")} />
              {item.label}
              {activeTab === item.id && <motion.div layoutId="activeInd" className="ml-auto w-1.5 h-1.5 bg-blue-500 rounded-full" />}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-[#EDEDF2] space-y-4">
          <div className="bg-blue-50 p-4 rounded-2xl">
            <p className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter mb-1">Status Servidor TN</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-mono font-bold tracking-tight">192.168.0.11:5433</span>
            </div>
          </div>
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-md uppercase">
              {user.username.slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate capitalize">{user.username}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{user.role}</p>
            </div>
            <button onClick={() => setUser(null)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
               <ArrowUpRight size={16} className="rotate-45" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-20 border-b border-[#EDEDF2] bg-white/80 backdrop-blur-md flex items-center justify-between px-10 z-30 sticky top-0 shrink-0">
          <div className="flex flex-col relative">
            <div className="flex items-center gap-4 bg-[#F0F2F7] px-5 py-2.5 rounded-2xl w-[450px] transition-all focus-within:ring-4 focus-within:ring-blue-100 focus-within:bg-white border border-transparent focus-within:border-blue-200 group">
              <Search size={18} className="text-gray-400 group-focus-within:text-blue-500 transition-colors" />
              <input 
                type="text" 
                value={commandSearch}
                onChange={(e) => {
                  setCommandSearch(e.target.value);
                  setShowCommandResults(true);
                }}
                onFocus={() => setShowCommandResults(true)}
                placeholder="Buscar em Vendas, Estoque ou Nota Fiscal..." 
                className="bg-transparent border-none text-sm w-full focus:outline-none placeholder:text-gray-500 font-medium"
              />
            </div>
            
            <AnimatePresence>
              {showCommandResults && filteredCommands.length > 0 && (
                <>
                  <div className="fixed inset-0 z-[-1]" onClick={() => setShowCommandResults(false)}></div>
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-14 left-0 w-full bg-white border border-[#EDEDF2] rounded-3xl shadow-2xl p-4 overflow-hidden z-40"
                  >
                    <p className="px-4 py-2 text-[10px] font-black uppercase text-gray-400 tracking-widest border-b mb-2">Comandos Rápidos</p>
                    <div className="max-h-[300px] overflow-y-auto pr-1">
                      {filteredCommands.map(cmd => (
                        <button 
                          key={cmd.id}
                          onClick={() => handleCommand(cmd.id)}
                          className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-50 rounded-2xl transition-all group text-left"
                        >
                          <div className="w-10 h-10 bg-gray-50 group-hover:bg-black group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                            <cmd.icon size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">{cmd.label}</p>
                            <p className="text-[10px] text-gray-400 font-medium">Atalho rápido para {cmd.label}</p>
                          </div>
                          <ChevronRight size={14} className="ml-auto text-gray-300 group-hover:text-black transition-all" />
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-4 relative">
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="p-3 text-gray-500 hover:bg-gray-100 rounded-2xl relative transition-all active:scale-90"
            >
              <Bell size={22} />
              {(summary?.aniversariantes?.length > 0 || summary?.contasPagar?.length > 0) && (
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
              )}
            </button>

            <AnimatePresence>
              {isNotifOpen && (
                <>
                  <div className="fixed inset-0 z-[-1]" onClick={() => setIsNotifOpen(false)}></div>
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 10, x: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 top-16 w-80 bg-white border border-[#EDEDF2] rounded-[32px] shadow-2xl p-6 z-50 space-y-4"
                  >
                    <h4 className="font-black text-[10px] uppercase tracking-widest text-gray-400 px-2 italic">Alertas do Dia</h4>
                    
                    <div className="max-h-64 overflow-y-auto space-y-4 pr-1 custom-scrollbar no-scrollbar scroll-smooth">
                      {summary?.aniversariantes?.map((a: any, i: number) => (
                        <div key={i} className="flex gap-3 p-3 bg-blue-50/50 rounded-2xl items-center border border-blue-50">
                          <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                             <Gift size={16} />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-black text-gray-900 leading-tight">{a.nome} 🎉</p>
                            <p className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter">Aniversário Hoje!</p>
                          </div>
                        </div>
                      ))}

                      {summary?.contasPagar?.map((c: any, i: number) => (
                        <div key={i} className="flex gap-3 p-3 bg-red-50/50 rounded-2xl items-center border border-red-50">
                          <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
                             <AlertCircle size={16} />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-black text-gray-900 leading-tight">{c.descricao}</p>
                            <p className="text-[10px] font-bold text-red-600 uppercase tracking-tighter">Vencimento: R$ {(c.valor_centavos/100).toLocaleString('pt-BR')}</p>
                          </div>
                        </div>
                      ))}

                      {(!summary?.aniversariantes?.length && !summary?.contasPagar?.length) && (
                        <div className="py-10 text-center opacity-50 grayscale">
                           <Bell size={32} className="mx-auto mb-2 text-gray-300" />
                           <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Silêncio Absoluto...</p>
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => handleCommand('settings')}
                      className="w-full py-3 bg-gray-50 hover:bg-black hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      Acessar Central de Ajustes
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <button 
              onClick={() => setIsAiOpen(true)}
              className="px-6 py-3 bg-[#F0F2F7] hover:bg-black hover:text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-3 transition-all hover:shadow-xl active:scale-95 group"
            >
              <Sparkles size={16} className="text-blue-500 group-hover:text-blue-300" />
              Cupinxa AI
            </button>
          </div>

          <div className="h-8 w-[1px] bg-gray-200"></div>

          <div className="relative">
            <button 
              onClick={() => setIsQuickOpsOpen(!isQuickOpsOpen)}
              className={cn(
                "bg-black text-white px-6 py-3 rounded-2xl text-sm font-bold hover:shadow-2xl hover:shadow-black/20 active:scale-95 transition-all flex items-center gap-2",
                isQuickOpsOpen && "ring-4 ring-black/10"
              )}
            >
              <Plus size={18} />
              Operação Rápida
            </button>
              
              <AnimatePresence>
                {isQuickOpsOpen && (
                  <>
                    <div className="fixed inset-0 z-[-1]" onClick={() => setIsQuickOpsOpen(false)}></div>
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="absolute top-16 right-0 w-80 bg-white border border-[#EDEDF2] rounded-[32px] shadow-2xl p-6 z-40 overflow-hidden"
                    >
                      <h4 className="font-black text-xl tracking-tighter mb-6 italic font-serif">Ações Essenciais</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <QuickOpButton 
                          icon={Users} 
                          label="Novo Cliente" 
                          color="blue"
                          onClick={() => {
                            handleCommand('customers_new');
                            setIsQuickOpsOpen(false);
                          }} 
                        />
                        <QuickOpButton 
                          icon={Package} 
                          label="Novo Item" 
                          color="indigo"
                          onClick={() => {
                            handleCommand('inventory_entry');
                            setIsQuickOpsOpen(false);
                          }} 
                        />
                        <QuickOpButton 
                          icon={ShoppingCart} 
                          label="Vender" 
                          color="green"
                          onClick={() => {
                            handleCommand('pos');
                            setIsQuickOpsOpen(false);
                          }} 
                        />
                        <QuickOpButton 
                          icon={Cpu} 
                          label="Montar PC" 
                          color="amber"
                          onClick={() => {
                            handleCommand('builds');
                            setIsQuickOpsOpen(false);
                          }} 
                        />
                      </div>
                      <div className="mt-6 pt-6 border-t">
                        <button 
                          onClick={() => {
                            handleCommand('sales');
                            setIsQuickOpsOpen(false);
                          }}
                          className="w-full flex items-center justify-between text-xs font-black uppercase tracking-widest text-[#6B6B7B] hover:text-black transition-colors"
                        >
                          Ver Todas as Vendas
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'home' && <DashboardView summary={summary} period={dashboardPeriod} setPeriod={setDashboardPeriod} />}
              {activeTab === 'pos' && <POSView products={products} setSummary={setSummary} />}
              {activeTab === 'inventory' && (
                <InventoryView 
                  products={products} 
                  initialSubTab={inventorySubTab} 
                  onSubTabChange={() => setInventorySubTab(null)} 
                />
              )}
              {activeTab === 'customers' && (
                <CustomersView 
                  initialShowModal={customerModalOpen} 
                  onModalClose={() => setCustomerModalOpen(false)} 
                />
              )}
              {activeTab === 'builds' && <BuildsView products={products} />}
              {activeTab === 'sales' && <SalesListView />}
              {activeTab === 'pos_sales' && <PostSalesView />}
              {activeTab === 'finance' && <FinanceView summary={summary} />}
              {activeTab === 'settings' && <SettingsView user={user} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Cupinxa AI Floating Panel */}
        <CupinxaChat isOpen={isAiOpen} onClose={() => setIsAiOpen(false)} />
      </main>
    </div>
  );
}

// --- SUB-VIEWS ---

function QuickOpButton({ icon: Icon, label, color, onClick }: any) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-600 hover:text-white',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-600 hover:text-white',
    green: 'bg-green-50 text-green-600 border-green-100 hover:bg-green-600 hover:text-white',
    amber: 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-600 hover:text-white',
  };
  
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-3 p-4 rounded-2xl border transition-all text-center group",
        colors[color as keyof typeof colors]
      )}
    >
      <Icon size={20} className="transition-transform group-hover:scale-110" />
      <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    </button>
  );
}

function DashboardView({ summary, period, setPeriod }: any) {
  if (!summary) return (
    <div className="p-10 text-center font-bold text-gray-400 animate-pulse">
      Sincronizando com Banco de Dados...
    </div>
  );

  const saldoReal = (summary.saldoCaixa || 0) - (summary.custoEstoque || 0);
  const qtdMembros = parseInt(summary.configs?.qtd_membros || 1);
  const metaIndividual = parseFloat(summary.configs?.meta_lucro_membro || 5000);
  const lucroPorMembro = (summary.lucroMes || 0) / qtdMembros;
  const porcentagemMeta = Math.min(100, (lucroPorMembro / metaIndividual) * 100);

  return (
    <div className="p-10 space-y-10 max-w-7xl mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-black text-blue-600 uppercase tracking-[0.2em] mb-2">Resumo Operacional</p>
          <h2 className="text-4xl font-black tracking-tighter">Double Control.</h2>
        </div>
        <div className="flex bg-white border border-gray-200 p-1.5 rounded-2xl shadow-sm gap-1">
          {[
            { label: 'Hoje', value: 'today' }, 
            { label: '7 dias', value: '7days' }, 
            { label: 'Mensal', value: 'month' }
          ].map(p => (
            <button 
              key={p.value} 
              onClick={() => setPeriod(p.value)}
              className={cn("px-5 py-2 text-xs font-bold rounded-xl transition-all", period === p.value ? "bg-black text-white shadow-xl" : "text-gray-500 hover:text-black hover:bg-gray-100")}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Receita (Período)" value={`R$ ${summary.receitaTotal.toLocaleString('pt-BR')}`} change="Vendas" trend="up" />
        <KPICard title="Valor Estoque" value={`R$ ${summary.custoEstoque.toLocaleString('pt-BR')}`} change={`${summary.itensFisicos || 0} Itens`} trend="up" />
        <KPICard title="Lucro Bruto" value={`R$ ${summary.lucroMes.toLocaleString('pt-BR')}`} change="Resultado" trend="up" />
        <KPICard 
          title="Ganho por Sócio" 
          value={`R$ ${lucroPorMembro.toLocaleString('pt-BR')}`} 
          change={`${Math.round(porcentagemMeta)}% da Meta`} 
          trend={porcentagemMeta > 50 ? "up" : "down"} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white border border-[#EDEDF2] rounded-[32px] p-10 shadow-sm">
           <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="font-black text-2xl tracking-tighter">Performance de Vendas</h3>
              <p className="text-sm text-gray-500 font-medium">Fluxo de receita do período selecionado</p>
            </div>
           </div>
           <div className="h-[350px]">
            {summary.chartData && summary.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={summary.chartData}>
                  <defs>
                    <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F7" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#A0A0B0' }} dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#A0A0B0' }} />
                  <Tooltip 
                    formatter={(value: any) => [`R$ ${Number(value).toLocaleString('pt-BR')}`, 'Receita']}
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.12)', padding: '16px' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={5} fillOpacity={1} fill="url(#chartGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 font-bold text-sm">
                Nenhuma venda registrada no período.
              </div>
            )}
           </div>
        </div>

        <div className="bg-white border border-[#EDEDF2] rounded-[32px] p-10 shadow-sm relative overflow-hidden">
          <h3 className="font-black text-2xl tracking-tighter mb-8 relative z-10">Alertas & Hoje</h3>
          <div className="space-y-8 relative z-10">
            {summary.aniversariantes?.map((a: any) => (
              <ActivityLine key={a.nome} label={`Bday: ${a.nome}`} value="Enviar parabéns!" time={new Date(a.data_nascimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'})} status="success" />
            ))}
            {summary.contasPagar?.map((c: any) => (
              <div key={c.id} className="flex gap-4 items-start group">
                <div className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 shadow-sm shadow-black/20 bg-red-500" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <p className="text-sm font-bold text-gray-900 truncate pr-2">{c.descricao}</p>
                    <span className="text-[10px] font-bold text-gray-400 font-mono italic whitespace-nowrap">{new Date(c.data_vencimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-sm font-black text-red-600 tracking-tight">R$ {(c.valor_centavos / 100).toLocaleString('pt-BR')}</p>
                    <button 
                      onClick={async () => {
                        await fetch(`/api/finance/expenses/${c.id}/pay`, { method: 'PUT' });
                        window.location.reload();
                      }}
                      className="px-3 py-1 bg-gray-100 hover:bg-black hover:text-white rounded-lg text-[10px] font-black uppercase transition-all"
                    >
                      Pagar
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {(!summary.aniversariantes?.length && !summary.contasPagar?.length) && (
              <p className="text-sm text-gray-400 font-medium italic">Nenhum alerta pendente para hoje.</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#EDEDF2] rounded-[32px] overflow-hidden shadow-sm">
         <div className="p-8 border-b bg-gray-50/50 flex justify-between items-center">
            <h3 className="font-black text-xl tracking-tighter">Estoque Crítico (Abaixo de 5 un)</h3>
            <span className="px-3 py-1 bg-red-100 text-red-600 rounded-lg text-[10px] font-black uppercase">
              {summary.lowStock?.length || 0} Itens Requerem Atenção
            </span>
         </div>
         <table className="w-full text-left">
            <thead>
               <tr className="bg-white">
                  <th className="px-8 py-4 text-[10px] font-black uppercase text-gray-400 tracking-widest">Produto</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase text-gray-400 tracking-widest">Categoria</th>
                  <th className="px-8 py-4 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Estoque</th>
               </tr>
            </thead>
            <tbody className="divide-y">
               {summary.lowStock?.map((p: any) => (
                 <tr key={p.id} className="group hover:bg-gray-50 transition-colors">
                    <td className="px-8 py-4 font-bold text-sm text-gray-900">{p.descricao}</td>
                    <td className="px-8 py-4">
                      <span className="px-3 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-600">{p.categoria_nome || 'Geral'}</span>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <span className="inline-block px-3 py-1 bg-red-50 text-red-600 rounded-lg text-xs font-black">{p.quantidade} un</span>
                    </td>
                 </tr>
               ))}
               {!summary.lowStock?.length && (
                 <tr><td colSpan={3} className="p-10 text-center text-sm font-bold text-gray-400">Nenhum produto em nível crítico.</td></tr>
               )}
            </tbody>
         </table>
      </div>
    </div>
  );
}

function KPICard({ title, value, change, trend }: any) {
  return (
    <div className="bg-white border border-[#EDEDF2] p-8 rounded-[24px] shadow-sm hover:shadow-xl transition-all group overflow-hidden relative">
      <div className={cn(
        "absolute bottom-0 right-0 w-24 h-24 translate-x-8 translate-y-8 rounded-full opacity-5 transition-transform group-hover:scale-150",
        trend === 'up' ? "bg-green-500" : "bg-red-500"
      )}></div>
      <p className="text-[#6B6B7B] text-xs font-bold uppercase tracking-widest mb-2">{title}</p>
      <h4 className="text-2xl font-black tracking-tighter mb-4">{value}</h4>
      <div className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black",
        trend === 'up' ? "bg-green-50 text-green-600" : 
        trend === 'down' ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-400"
      )}>
        {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        {change}
      </div>
    </div>
  );
}

function ActivityLine({ label, value, time, status }: any) {
  const colors = {
    success: 'bg-green-500',
    info: 'bg-blue-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500'
  };
  return (
    <div className="flex gap-4 items-start">
      <div className={cn("w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 shadow-sm shadow-black/20", colors[status as keyof typeof colors])} />
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <p className="text-sm font-bold text-gray-900 truncate pr-2">{label}</p>
          <span className="text-[10px] font-bold text-gray-300 font-mono italic whitespace-nowrap">{time}</span>
        </div>
        <p className="text-xs font-medium text-gray-500 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function POSView({ products, setSummary }: { products: any[]; setSummary: any }) {
  const [cart, setCart] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  // Advanced State
  const [vendedor, setVendedor] = useState('Mateus Klein');
  const [dataVenda, setDataVenda] = useState(new Date().toISOString().split('T')[0]);
  const [horaVenda, setHoraVenda] = useState(new Date().toLocaleTimeString('pt-BR', { hour12: false, hour: '2-digit', minute: '2-digit' }));
  const [discount, setDiscount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [maquinas, setMaquinas] = useState<any[]>([]);
  const [pagamentos, setPagamentos] = useState<any[]>([]);
  const [trocasPendentes, setTrocasPendentes] = useState<any[]>([]);
  
  // Current Payment Entry State
  const [metodoAtual, setMetodoAtual] = useState('Pix');
  const [valorMetodo, setValorMetodo] = useState<number>(0);
  const [maquinaId, setMaquinaId] = useState<string>('');
  const [valorLiquido, setValorLiquido] = useState<number>(0);
  
  // Modals
  const [showTrocaModal, setShowTrocaModal] = useState(false);
  const [newTroca, setNewTroca] = useState({ descricao: '', categoria_id: '', valor: 0, quantidade: 1 });

  const [categories, setCategories] = useState<any[]>([]);
  const [builds, setBuilds] = useState<any[]>([]);
  
  useEffect(() => {
    fetch('/api/customers').then(res => res.json()).then(data => setCustomers(data));
    fetch('/api/categories').then(res => res.json()).then(data => setCategories(data));
    fetch('/api/pc-builds').then(res => res.json()).then(data => setBuilds(data));
    fetch('/api/maquininhas').then(res => res.json()).then(data => setMaquinas(data));
  }, []);

  const filteredProducts = products.filter(p => 
    p.descricao.toLowerCase().includes(search.toLowerCase()) || 
    (p.categoria_nome && p.categoria_nome.toLowerCase().includes(search.toLowerCase()))
  );

  const addToCart = (product: any) => {
    setCart([...cart, { ...product, cartId: Date.now() }]);
  };

  const removeFromCart = (cartId: number) => {
    setCart(cart.filter(i => i.cartId !== cartId));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.valor * (item.quantidade || 1)), 0);
  const totalGeral = Math.max(0, subtotal - discount);
  const totalPago = pagamentos.reduce((sum, p) => sum + p.valor, 0);
  const restante = Math.max(0, totalGeral - totalPago);

  useEffect(() => {
    if (restante > 0) setValorMetodo(restante);
  }, [restante]);

  const addPagamento = () => {
    if (valorMetodo <= 0) return;
    
    if (metodoAtual === 'Troca') {
      setNewTroca(prev => ({ ...prev, valor: valorMetodo }));
      setShowTrocaModal(true);
      return;
    }

    const maquina = maquinas.find(m => m.id.toString() === maquinaId);
    
    setPagamentos([...pagamentos, {
      metodo: metodoAtual,
      valor: valorMetodo,
      valor_liquido: metodoAtual.includes('Cartão') ? valorLiquido : valorMetodo,
      maquina_id: maquina ? parseInt(maquinaId) : null,
      maquina_nome: maquina ? maquina.nome : null,
      key: Date.now()
    }]);
    
    setValorMetodo(0);
    setMaquinaId('');
    setValorLiquido(0);
  };

  const removePagamento = (key: number) => {
    const pToRemove = pagamentos.find(p => p.key === key);
    if (pToRemove && pToRemove.metodo.startsWith('Troca')) {
      // Find and remove from trocasPendentes by matching description/value if needed
      // For simplicity we'll just filter both by key if we added key to trocas or use index
    }
    setPagamentos(pagamentos.filter(p => p.key !== key));
  };

  const handleLoadBuild = async (buildId: string) => {
    if (!buildId) return;
    const res = await fetch(`/api/pc-builds/${buildId}`);
    const data = await res.json();
    
    // Check stock
    const outOfStock = data.itens.some((i: any) => i.quantidade > i.estoque_disponivel);
    if (outOfStock) {
      return alert("Estoque insuficiente para importar montagem.");
    }
    
    setCart([
      ...cart, 
      ...data.itens.map((i: any) => ({
        id: i.produto_id,
        descricao: i.descricao,
        valor: i.valor_unitario_centavos / 100,
        quantidade: i.quantidade,
        cartId: Date.now() + Math.random() // Ensure unique ID per cart item
      }))
    ]);
    if (data.cliente_id) setSelectedCustomerId(data.cliente_id.toString());
    alert("Montagem carregada com sucesso!");
  };

  const handleRegisterSale = async () => {
    if (!selectedCustomerId) return alert("Selecione um cliente!");
    if (cart.length === 0) return alert("Carrinho vazio!");
    if (restante > 0.01) return alert(`Falta lançar pagamentos: R$ ${restante.toLocaleString('pt-BR')}`);

    setIsProcessing(true);
    try {
      const combinedDateTime = `${dataVenda} ${horaVenda}:00`;
      const formaPgtoText = pagamentos.map(p => `${p.metodo}${p.maquina_nome ? ` [${p.maquina_nome}]` : ''}: R$ ${p.valor.toLocaleString('pt-BR')}`).join(' | ');

      const response = await fetch('/api/sales/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente_id: parseInt(selectedCustomerId),
          vendedor,
          forma_pagamento: formaPgtoText,
          itens: cart.map(i => ({ id: i.id, quantidade: i.quantidade || 1, valor_unitario: i.valor })),
          desconto: discount,
          valor_total: totalGeral,
          data_venda: combinedDateTime,
          pagamentos_detalhados: pagamentos.map(p => ({
            metodo: p.metodo,
            valor: p.valor,
            valor_liquido: p.valor_liquido,
            maquina_id: p.maquina_id
          })),
          trocas_pendentes: trocasPendentes
        })
      });

      if (response.ok) {
        alert("Venda registrada com sucesso!");
        setCart([]);
        setPagamentos([]);
        setTrocasPendentes([]);
        setDiscount(0);
        fetch('/api/dashboard/summary').then(res => res.json()).then(data => setSummary(data));
      } else {
        alert("Erro ao registrar venda.");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmTroca = () => {
    if (!newTroca.descricao || !newTroca.categoria_id || newTroca.valor <= 0) {
      return alert("Preencha todos os campos da troca.");
    }
    
    setTrocasPendentes([...trocasPendentes, newTroca]);
    setPagamentos([...pagamentos, {
      metodo: `Troca: ${newTroca.descricao}`,
      valor: newTroca.valor,
      valor_liquido: newTroca.valor,
      maquina_id: null,
      key: Date.now()
    }]);
    
    setNewTroca({ descricao: '', categoria_id: '', valor: 0, quantidade: 1 });
    setShowTrocaModal(false);
  };

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden">
      <div className="flex-1 p-10 overflow-y-auto space-y-8 bg-white border-r">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-3xl font-black tracking-tighter">Terminal de Vendas</h2>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-1 mr-4 inline-block">Operador: {vendedor}</p>
            </div>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black text-gray-400 uppercase">Vendedor</label>
                <input value={vendedor} onChange={e => setVendedor(e.target.value)} className="px-3 py-2 bg-gray-50 border rounded-xl text-xs font-bold focus:outline-none" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black text-gray-400 uppercase">Data</label>
                <input type="date" value={dataVenda} onChange={e => setDataVenda(e.target.value)} className="px-3 py-2 bg-gray-50 border rounded-xl text-xs font-bold focus:outline-none" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black text-gray-400 uppercase">Hora</label>
                <input type="time" value={horaVenda} onChange={e => setHoraVenda(e.target.value)} className="px-3 py-2 bg-gray-50 border rounded-xl text-xs font-bold focus:outline-none" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black text-gray-400 uppercase">Build</label>
                <select 
                  onChange={e => handleLoadBuild(e.target.value)}
                  className="px-3 py-2 bg-blue-50 text-blue-700 border-none rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="">Montagens...</option>
                  {builds.map(b => b.id && <option key={b.id} value={b.id}>{b.nome}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-black text-gray-400 uppercase">Cliente</label>
                <select 
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="px-3 py-2 bg-gray-100 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="">Selecione o Cliente</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
            </div>
        </div>

        <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar produtos por nome ou categoria..." 
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-black transition-all" 
            />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProducts.map(product => (
            <div key={product.id} className="bg-white border border-[#EDEDF2] p-6 rounded-[32px] hover:border-black transition-all flex flex-col justify-between group shadow-sm">
               <div>
                 <div className="flex justify-between items-start mb-4">
                   <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-black group-hover:bg-black group-hover:text-white transition-colors">
                     <Package size={20} />
                   </div>
                   <span className={cn("text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-widest", product.quantidade > 0 ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600")}>
                     {product.quantidade} un em estoque
                   </span>
                 </div>
                 <h4 className="font-bold text-base leading-tight mb-2 pr-4">{product.descricao}</h4>
                 <p className="text-xl font-black tracking-tighter text-blue-600">R$ {product.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
               </div>
               <button 
                  disabled={product.quantidade <= 0}
                  onClick={() => addToCart(product)}
                  className="mt-6 w-full py-3 bg-gray-50 border border-transparent text-xs font-black uppercase rounded-xl hover:bg-black hover:text-white transition-all disabled:opacity-30"
               >
                 Adicionar ao Carrinho
               </button>
            </div>
          ))}
        </div>
      </div>

      <div className="w-full lg:w-[480px] bg-white border-l p-10 flex flex-col relative z-10 shadow-2xl">
        <div className="flex items-center justify-between mb-8">
          <h3 className="font-black text-2xl tracking-tighter">Carrinho</h3>
          <div className="px-4 py-1.5 bg-black text-white rounded-full text-[10px] font-black tracking-widest uppercase">{cart.length} ITENS</div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 mb-8 pr-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-10 text-center grayscale py-20 border-2 border-dashed border-gray-100 rounded-[32px]">
              <ShoppingCart size={48} className="mb-4" />
              <p className="font-black text-[10px] uppercase tracking-widest">Aguardando Produtos</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.cartId} className="bg-gray-50/50 border border-[#F1F1F7] p-4 rounded-2xl flex justify-between items-center group">
                <div className="flex-1 min-w-0 pr-4">
                  <p className="font-bold text-xs truncate text-gray-900">{item.descricao}</p>
                  <p className="text-xs font-black tracking-tight text-blue-600 mt-0.5">R$ {item.valor.toLocaleString('pt-BR')}</p>
                </div>
                <button onClick={() => removeFromCart(item.cartId)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-white rounded-lg transition-all shadow-sm">
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-8 border-t space-y-6 bg-white">
          <div className="space-y-4">
             <div className="flex justify-between items-center text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                <span>Subtotal</span>
                <span className="text-gray-900 font-mono text-xs font-bold">R$ {subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
             </div>
             
             <div className="flex justify-between items-center text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                <span>Desconto Aplicado</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">R$</span>
                  <input type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} className="w-24 px-2 py-1 bg-gray-50 border rounded-lg text-right font-mono text-xs font-bold focus:outline-none" />
                </div>
             </div>

             <div className="bg-black text-white p-6 rounded-[24px] shadow-xl shadow-black/10">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-1 text-center font-bold">Total Líquido</p>
                <p className="text-3xl font-black tracking-tighter text-center italic">R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
             </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-[28px] border border-[#EDEDF2] space-y-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 font-bold">Gerenciar Pagamentos</p>
            
            {pagamentos.length > 0 && (
              <div className="space-y-2 mb-4">
                {pagamentos.map(p => (
                   <div key={p.key} className="flex justify-between items-center bg-white p-3 rounded-xl border border-[#F1F1F7] text-xs">
                      <div className="flex-1">
                        <span className="font-bold">{p.metodo}</span>
                        {p.maquina_nome && <span className="text-[10px] text-gray-400 ml-2">({p.maquina_nome})</span>}
                      </div>
                      <div className="flex items-center gap-3">
                         <span className="font-black text-blue-600">R$ {p.valor.toLocaleString('pt-BR')}</span>
                         <button onClick={() => removePagamento(p.key)} className="text-red-400 hover:text-red-600"><X size={14}/></button>
                      </div>
                   </div>
                ))}
              </div>
            )}

            {restante > 0.01 && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <select value={metodoAtual} onChange={e => setMetodoAtual(e.target.value)} className="p-3 bg-white border rounded-xl text-xs font-bold focus:outline-none">
                    <option value="Pix">Pix</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Cartão de Crédito">Cartão Crédito</option>
                    <option value="Cartão de Débito">Cartão Débito</option>
                    <option value="Troca">Troca</option>
                    <option value="Outros">Outros</option>
                  </select>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 font-bold">R$</span>
                    <input type="number" value={valorMetodo} onChange={e => setValorMetodo(Number(e.target.value))} className="w-full pl-8 pr-3 py-3 bg-white border rounded-xl text-xs font-mono font-bold focus:outline-none text-right" />
                  </div>
                </div>

                {metodoAtual.includes('Cartão') && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <select value={maquinaId} onChange={e => setMaquinaId(e.target.value)} className="w-full p-3 bg-white border rounded-xl text-xs font-bold focus:outline-none">
                       <option value="">Selecione a Maquininha...</option>
                       {maquinas.map(m => m.ativa && <option key={m.id} value={m.id}>{m.nome}</option>)}
                    </select>
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-black text-gray-400 uppercase px-1 font-bold">Valor Líquido (Receber)</label>
                      <input type="number" value={valorLiquido} onChange={e => setValorLiquido(Number(e.target.value))} className="w-full p-3 bg-white border rounded-xl text-xs font-mono font-bold text-green-600 focus:outline-none text-right" placeholder="Valor que cai na conta" />
                    </div>
                  </div>
                )}

                <button onClick={addPagamento} className="w-full py-4 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all shadow-lg shadow-black/20">
                  Adicionar Pagamento
                </button>
              </div>
            )}

            {restante <= 0.01 && totalGeral > 0 && (
              <div className="p-5 bg-green-50 rounded-2xl border border-green-100 flex items-center gap-3 animate-in zoom-in">
                <CheckCircle2 size={18} className="text-green-500" />
                <span className="text-[10px] font-black text-green-700 uppercase tracking-widest font-bold">Total Atingido com Sucesso</span>
              </div>
            )}
          </div>
          
          <button 
            disabled={cart.length === 0 || isProcessing || restante > 0.01}
            onClick={handleRegisterSale}
            className={cn(
              "w-full py-6 rounded-[32px] font-black text-sm uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center gap-3 active:scale-95",
              (restante <= 0.01 && cart.length > 0) ? "bg-blue-600 text-white shadow-blue-200" : "bg-gray-100 text-gray-400 shadow-none cursor-not-allowed"
            )}
          >
            {isProcessing ? 'Processando Venda...' : 'Finalizar Venda'}
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Troca Modal */}
      {showTrocaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex justify-center items-center p-4">
          <div className="bg-white rounded-[40px] p-12 w-full max-w-lg shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full translate-x-16 -translate-y-16 -z-10" />
            <h3 className="font-black text-3xl tracking-tighter mb-2">Item de Troca</h3>
            <p className="text-gray-500 text-sm mb-8 font-medium font-bold">Este item será adicionado automaticamente ao estoque.</p>
            
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block font-bold">Descrição do Item</label>
                <input placeholder="Ex: Monitor Gamer AOC 24 Usado" value={newTroca.descricao} onChange={e => setNewTroca({...newTroca, descricao: e.target.value})} className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block font-bold">Categoria</label>
                  <select value={newTroca.categoria_id} onChange={e => setNewTroca({...newTroca, categoria_id: e.target.value})} className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black">
                    <option value="">Selecione...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1 block font-bold">Valor Avaliado</label>
                  <input type="number" value={newTroca.valor} onChange={e => setNewTroca({...newTroca, valor: Number(e.target.value)})} className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-black text-right" />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                 <button onClick={handleConfirmTroca} className="flex-1 bg-black text-white font-black uppercase text-xs tracking-widest py-5 rounded-2xl hover:bg-gray-800 shadow-xl shadow-black/10 transition-all font-bold">Confirmar e Adicionar</button>
                 <button onClick={() => setShowTrocaModal(false)} className="flex-1 bg-gray-50 text-gray-400 font-bold py-5 rounded-2xl hover:bg-gray-100 transition-all">Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InventoryView({ products, initialSubTab, onSubTabChange }: { products: any[], initialSubTab?: string | null, onSubTabChange?: () => void }) {
  const [activeSubTab, setActiveTab ] = useState('Gerenciar Produtos');

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
      if (onSubTabChange) onSubTabChange();
    }
  }, [initialSubTab]);

  const [showModal, setShowModal] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [newProduct, setNewProduct] = useState({ descricao: '', valor: 0, categoria_id: '', quantidade: 1 });
  const [history, setHistory] = useState<any[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Todos');

  // Adjustment state
  const [adjProduct, setAdjProduct] = useState('');
  const [adjQty, setAdjQty] = useState(1);
  const [adjReason, setAdjReason] = useState('');

  // Cleanup state
  const [password, setPassword] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    fetch('/api/categories').then(res => res.json()).then(data => setCategories(data));
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab === 'Histórico') {
      fetch('/api/inventory/history').then(res => res.json()).then(data => setHistory(data));
    }
  }, [activeSubTab]);

  const handleAddProduct = async () => {
    if (!newProduct.descricao || !newProduct.categoria_id) return alert("Preencha os campos obrigatórios.");
    await fetch('/api/inventory/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newProduct, categoria_id: parseInt(newProduct.categoria_id) })
    });
    setNewProduct({ descricao: '', valor: 0, categoria_id: '', quantidade: 1 });
    setShowModal(false);
    window.location.reload(); 
  };

  const handleAddCategory = async () => {
    if (!newCategory) return;
    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: newCategory })
    });
    setNewCategory('');
    fetch('/api/categories').then(res => res.json()).then(data => setCategories(data));
  };

  const handleDeleteCategory = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir esta categoria? Os produtos nela ficarão órfãos ou serão movidos para Geral.')) {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      fetch('/api/categories').then(res => res.json()).then(data => setCategories(data));
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir o cadastro permanentemente?')) {
      await fetch(`/api/inventory/products/${id}`, { method: 'DELETE' });
      window.location.reload();
    }
  };

  const handleAdjustment = async () => {
    if (!adjProduct || !adjReason) return alert("Preencha todos os campos.");
    // Registrar saída (ajuste/perda)
    const res = await fetch('/api/inventory/adjustment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: parseInt(adjProduct), qty: adjQty, reason: adjReason })
    });
    if (res.ok) {
       alert("Baixa realizada com sucesso!");
       setAdjProduct('');
       setAdjQty(1);
       setAdjReason('');
       window.location.reload();
    }
  };

  const handleReset = async () => {
    if (password !== '@Teteuscombate1') return alert("Senha incorreta.");
    const res = await fetch('/api/settings/reset-inventory', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      alert("Estoque zerado com sucesso!");
      window.location.reload();
    }
  };

  const menuActions = ["Entrada de Nota", "Ajuste/Perda", "Categorias", "Gerenciar Produtos", "Histórico", "Limpeza"];

  const filtered = products.filter(p => {
    const matchesSearch = p.descricao.toLowerCase().includes(search.toLowerCase());
    const matchesCat = catFilter === 'Todos' || p.categoria_nome === catFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="p-10 space-y-8 max-w-7xl mx-auto">
       <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black tracking-tighter">📦 Gestão de Estoque</h2>
          <p className="text-sm text-gray-500 font-medium">Controle centralizado de ativos e componentes.</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 border-b">
        {menuActions.map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-5 py-2.5 font-bold text-xs uppercase tracking-widest rounded-xl transition-all whitespace-nowrap", 
              activeSubTab === tab ? "bg-black text-white shadow-lg" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeSubTab === 'Gerenciar Produtos' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-6 rounded-3xl border shadow-sm">
             <div className="flex-1 relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  placeholder="Pesquisar produto..." 
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-black"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
             </div>
             <select 
               className="px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold min-w-[200px]"
               value={catFilter}
               onChange={e => setCatFilter(e.target.value)}
             >
                <option value="Todos">Todas as Categorias</option>
                {categories.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}
             </select>
          </div>
          
          <div className="bg-white border rounded-[32px] overflow-hidden shadow-sm">
             <table className="w-full text-left">
                <thead>
                   <tr className="bg-gray-50 border-b">
                      <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest">Produto</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest">Categoria</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest">Estoque</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase text-gray-400 tracking-widest text-right">Ações</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                   {filtered.map(p => (
                     <tr key={p.id} className="group hover:bg-gray-50/50 transition-colors">
                        <td className="px-8 py-5">
                           <p className="font-bold text-sm text-gray-900">{p.descricao}</p>
                           <p className="text-[10px] font-mono text-blue-600 font-bold uppercase mt-0.5">R$ {p.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        </td>
                        <td className="px-8 py-5">
                          <span className="px-3 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-600">{p.categoria_nome || 'Geral'}</span>
                        </td>
                        <td className="px-8 py-5 text-center">
                          <div className={cn(
                            "inline-block px-3 py-1 rounded-full text-xs font-black",
                            p.quantidade <= 0 ? "bg-red-50 text-red-500" :
                            p.quantidade < 5 ? "bg-amber-50 text-amber-600" : "bg-green-50 text-green-600"
                          )}>
                            {p.quantidade} un
                          </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                           <button 
                             onClick={() => handleDeleteProduct(p.id)}
                             className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                           >
                             <Trash2 size={16} />
                           </button>
                        </td>
                     </tr>
                   ))}
                </tbody>
             </table>
          </div>
        </div>
      )}

      {activeSubTab === 'Entrada de Nota' && (
        <div className="bg-white border rounded-[32px] p-12 max-w-2xl mx-auto shadow-xl space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Plus size={32} />
            </div>
            <h3 className="text-2xl font-black tracking-tighter">Entrada de Produtos</h3>
            <p className="text-sm text-gray-500 font-medium">Cadastre novos itens ou reponha estoque via nota fiscal.</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Descrição do Produto</label>
              <input 
                placeholder="Ex: Processador AMD Ryzen 5 5600" 
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                value={newProduct.descricao} 
                onChange={e => setNewProduct({...newProduct, descricao: e.target.value})} 
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Preço Unitário (R$)</label>
                <input 
                  type="number"
                  placeholder="0.00"
                  className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-black"
                  value={newProduct.valor} 
                  onChange={e => setNewProduct({...newProduct, valor: parseFloat(e.target.value)})} 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Quantidade</label>
                <input 
                  type="number"
                  className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-black"
                  value={newProduct.quantidade} 
                  onChange={e => setNewProduct({...newProduct, quantidade: parseInt(e.target.value)})} 
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
              <select 
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                value={newProduct.categoria_id}
                onChange={e => setNewProduct({...newProduct, categoria_id: e.target.value})}
              >
                <option value="">Selecione...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>

            <button onClick={handleAddProduct} className="w-full py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest hover:shadow-2xl transition-all shadow-black/20">
              Registrar Entrada
            </button>
          </div>
        </div>
      )}

      {activeSubTab === 'Ajuste/Perda' && (
        <div className="bg-white border rounded-[32px] p-12 max-w-2xl mx-auto shadow-xl space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="text-2xl font-black tracking-tighter">Ajuste de Estoque</h3>
            <p className="text-sm text-gray-500 font-medium">Realize baixas por perda, quebra ou uso interno.</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 text-red-500">Produto p/ Baixa</label>
              <select 
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-red-500"
                value={adjProduct}
                onChange={e => setAdjProduct(e.target.value)}
              >
                <option value="">Selecione o produto...</option>
                {products.filter(p => p.quantidade > 0).map(p => (
                   <option key={p.id} value={p.id}>{p.descricao} (Estoque: {p.quantidade})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Quantidade a Baixar</label>
              <input 
                type="number"
                min="1"
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-red-500"
                value={adjQty}
                onChange={e => setAdjQty(parseInt(e.target.value))}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Motivo / Observação</label>
              <input 
                placeholder="Ex: Produto danificado ou teste interno"
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-red-500"
                value={adjReason}
                onChange={e => setAdjReason(e.target.value)}
              />
            </div>

            <button onClick={handleAdjustment} className="w-full py-5 bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest hover:shadow-2xl transition-all shadow-red-200">
              Confirmar Baixa Manual
            </button>
          </div>
        </div>
      )}

      {activeSubTab === 'Categorias' && (
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[32px] border shadow-sm flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome da Nova Categoria</label>
              <input 
                placeholder="Ex: Placas de Vídeo" 
                className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
              />
            </div>
            <button onClick={handleAddCategory} className="px-10 py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:shadow-xl transition-all">Adicionar</button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {categories.map(c => (
              <div key={c.id} className="bg-white p-10 border rounded-[32px] shadow-sm text-center group hover:border-black transition-all relative overflow-hidden">
                <button 
                  onClick={() => handleDeleteCategory(c.id)}
                  className="absolute top-4 right-4 p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={14} />
                </button>
                <div className="w-12 h-12 bg-gray-50 border rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:bg-black group-hover:text-white transition-colors">
                  <Package size={20} />
                </div>
                <p className="font-black text-sm tracking-tight text-gray-900 uppercase italic">{c.nome}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === 'Histórico' && (
        <div className="bg-white border rounded-[32px] overflow-hidden shadow-sm">
          <table className="w-full text-left">
            <thead>
               <tr className="bg-gray-50 text-[10px] font-black uppercase text-gray-400 tracking-widest border-b">
                  <th className="px-8 py-5">Data / Hora</th>
                  <th className="px-8 py-5">Tipo</th>
                  <th className="px-8 py-5">Produto</th>
                  <th className="px-8 py-5 text-center">Qtd</th>
                  <th className="px-8 py-5">Motivo</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
               {history.map(h => (
                 <tr key={h.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-8 py-5 text-xs font-mono font-bold text-gray-400">
                      {new Date(h.data_movimentacao).toLocaleString('pt-BR')}
                    </td>
                    <td className="px-8 py-5">
                      <span className={cn(
                        "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter", 
                        h.tipo === 'entrada' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                      )}>
                        {h.tipo === 'entrada' ? 'REPOSIÇÃO' : 'BAIXA'}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-sm font-bold text-gray-900">{h.produto_descricao}</td>
                    <td className="px-8 py-5 font-mono text-center font-black">{h.quantidade}</td>
                    <td className="px-8 py-5 text-xs font-medium text-gray-500 italic">"{h.reason || h.motivo}"</td>
                 </tr>
               ))}
               {history.length === 0 && (
                 <tr>
                    <td colSpan={5} className="p-20 text-center">
                       <BarChart3 size={48} className="mx-auto mb-4 text-gray-200" />
                       <p className="font-black text-gray-400 uppercase tracking-widest text-sm">Nenhum histórico disponível</p>
                    </td>
                 </tr>
               )}
            </tbody>
          </table>
        </div>
      )}

      {activeSubTab === 'Limpeza' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="bg-white border p-12 rounded-[40px] shadow-sm space-y-6 flex flex-col justify-between">
              <div>
                <h3 className="text-2xl font-black tracking-tighter">Limpeza Técnica</h3>
                <p className="text-sm text-gray-500 font-medium leading-relaxed">Remove permanentemente duplicatas e produtos com estoque zerado que poluem o banco de dados.</p>
              </div>
              <button 
                onClick={async () => {
                   await fetch('/api/inventory/clean-ghosts', { method: 'POST' });
                   alert('Sistema limpo!');
                   window.location.reload();
                }}
                className="w-full py-5 bg-gray-50 hover:bg-black hover:text-white border-2 border-dashed border-gray-200 hover:border-black rounded-3xl font-black uppercase text-xs tracking-widest transition-all"
              >
                Executar Faxina 👻
              </button>
           </div>

           <div className="bg-red-50/50 border border-red-100 p-12 rounded-[40px] shadow-sm space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-100 rounded-full translate-x-16 -translate-y-16 opacity-50" />
              <div className="relative z-10">
                <h3 className="text-2xl font-black tracking-tighter text-red-600 italic">Zerar Estoque Total</h3>
                <p className="text-sm text-red-500/80 font-medium leading-relaxed">⚠️ ATENÇÃO: Esta operação definirá a quantidade de TODOS os produtos cadastrados para ZERO. Útil para balanço anual.</p>
              </div>
              
              {!showResetConfirm ? (
                <button onClick={() => setShowResetConfirm(true)} className="w-full py-5 bg-red-600 text-white rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl shadow-red-200 relative z-10">
                  Iniciar Procedimento ☢️
                </button>
              ) : (
                <div className="space-y-4 relative z-10 animate-in fade-in slide-in-from-bottom-4">
                   <input 
                     type="password" 
                     placeholder="Senha de Autorização"
                     className="w-full p-4 bg-white border-2 border-red-200 rounded-2xl font-bold focus:ring-2 focus:ring-red-500 outline-none"
                     value={password}
                     onChange={e => setPassword(e.target.value)}
                   />
                   <div className="flex gap-2">
                     <button onClick={handleReset} className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all">Confirmar</button>
                     <button onClick={() => setShowResetConfirm(false)} className="flex-1 py-4 bg-white border border-red-200 text-red-600 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all">Cancelar</button>
                   </div>
                </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
}

function UserManagement({ user: currentUser }: { user: any }) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'standard',
    permissions: {
      home: true,
      pos: true,
      pos_sales: false,
      inventory: false,
      customers: true,
      builds: true,
      sales: false,
      finance: false,
      settings: false
    }
  });

  const loadUsers = () => {
    setLoading(true);
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setLoading(false);
      });
  };

  useEffect(loadUsers, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
    const method = editingUser ? 'PUT' : 'POST';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    if (res.ok) {
      setIsModalOpen(false);
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        role: 'standard',
        permissions: {
          home: true, pos: true, pos_sales: false, inventory: false, customers: true, builds: true, sales: false, finance: false, settings: false
        }
      });
      loadUsers();
    }
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
        <AlertCircle size={48} className="text-red-500" />
        <h3 className="text-xl font-black italic tracking-tighter uppercase">Acesso Restrito</h3>
        <p className="text-sm text-gray-500">Apenas administradores podem gerenciar usuários.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-black italic tracking-tighter uppercase">Gestão de Equipe</h3>
        <button 
          onClick={() => {
            setEditingUser(null);
            setFormData({
               username: '', password: '', role: 'standard',
               permissions: { home: true, pos: true, pos_sales: false, inventory: false, customers: true, builds: true, sales: false, finance: false, settings: false }
            });
            setIsModalOpen(true);
          }}
          className="bg-black text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
        >
          <Plus size={16} /> Novo Usuário
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(u => (
          <div key={u.id} className="bg-white border rounded-[32px] p-6 shadow-sm hover:shadow-xl transition-all group overflow-hidden">
             <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-900 group-hover:bg-black group-hover:text-white transition-colors">
                   <Users2 size={24} />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={() => {
                      setEditingUser(u);
                      setFormData({ ...u, password: '' });
                      setIsModalOpen(true);
                   }} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Plus size={18} /></button>
                   <button onClick={async () => {
                      if (confirm('Excluir este usuário?')) {
                        await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
                        loadUsers();
                      }
                   }} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={18} /></button>
                </div>
             </div>
             <h4 className="text-lg font-black tracking-tight capitalize">{u.username}</h4>
             <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-4">{u.role}</p>
             
             <div className="flex flex-wrap gap-1.5">
                {u.role === 'admin' ? (
                  <span className="px-3 py-1 bg-black text-white rounded-lg text-[9px] font-black uppercase">Acesso Total</span>
                ) : (
                  Object.entries(u.permissions || {}).filter(([_, v]) => v).map(([k]) => (
                    <span key={k} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-[9px] font-black uppercase">{k}</span>
                  ))
                )}
             </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
            <motion.div initial={{opacity:0, scale:0.9}} animate={{opacity:1, scale:1}} exit={{opacity:0, scale:0.9}} className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl p-10 overflow-hidden">
               <h3 className="text-2xl font-black italic tracking-tighter uppercase mb-6">{editingUser ? 'Editar Usuário' : 'Novo Usuário'}</h3>
               <form onSubmit={handleSave} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Username</label>
                       <input 
                        required 
                        className="w-full bg-gray-50 border-none rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                        value={formData.username}
                        onChange={e => setFormData({...formData, username: e.target.value})}
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{editingUser ? 'Senha (Deixe em branco para manter)' : 'Senha'}</label>
                       <input 
                        type="password"
                        required={!editingUser}
                        className="w-full bg-gray-50 border-none rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                       />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Nível de Acesso</label>
                    <select 
                      className="w-full bg-gray-50 border-none rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                      value={formData.role}
                      onChange={e => setFormData({...formData, role: e.target.value as any})}
                    >
                      <option value="standard">Padrão (Permissões Manuais)</option>
                      <option value="admin">Administrador (Tudo Liberado)</option>
                    </select>
                  </div>

                  {formData.role === 'standard' && (
                    <div className="space-y-4 pt-4 border-t">
                       <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Módulos Permitidos</p>
                       <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {Object.keys(formData.permissions).map((module) => (
                             <label key={module} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer group">
                                <input 
                                  type="checkbox"
                                  className="w-4 h-4 rounded text-black focus:ring-black border-gray-300"
                                  checked={(formData.permissions as any)[module]}
                                  onChange={e => setFormData({
                                    ...formData,
                                    permissions: { ...formData.permissions, [module]: e.target.checked }
                                  })}
                                />
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 group-hover:text-black transition-colors">{module}</span>
                             </label>
                          ))}
                       </div>
                    </div>
                  )}

                  <div className="flex gap-4 pt-6">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-8 py-4 bg-gray-100 text-black rounded-2xl text-[10px] font-black uppercase tracking-widest">Cancelar</button>
                    <button type="submit" className="flex-1 py-4 bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-all">Salvar Operador</button>
                  </div>
               </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LoginView({ onLogin }: { onLogin: (user: any) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await res.json();
      if (res.ok) {
        onLogin(data);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFE] flex items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-[600px] bg-gradient-to-b from-blue-50 to-transparent opacity-60"></div>
      <div className="absolute top-[-100px] right-[-100px] w-96 h-96 bg-blue-100 rounded-full blur-[120px] opacity-20"></div>
      <div className="absolute bottom-[-100px] left-[-100px] w-96 h-96 bg-indigo-100 rounded-full blur-[120px] opacity-20"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md bg-white border border-[#EDEDF2] rounded-[48px] shadow-2xl p-12 space-y-10 z-10"
      >
        <div className="flex flex-col items-center text-center">
           <div className="w-20 h-20 bg-gradient-to-br from-[#4F46E5] to-[#2563EB] rounded-[32px] flex items-center justify-center shadow-2xl shadow-blue-500/20 mb-8 relative overflow-hidden ring-1 ring-white/10 group">
              <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 transition-transform group-hover:scale-110 duration-500">
                <path d="M10 10H30C32.2091 10 34 11.7909 34 14V16C34 18.2091 32.2091 20 30 20H10V10Z" fill="white" />
                <path d="M10 20H26C28.2091 20 30 21.7909 30 24V26C30 28.2091 28.2091 30 26 30H10V20Z" fill="white" fillOpacity="0.75" />
                <path d="M10 30H22C24.2091 30 26 31.7909 26 34V34C26 36.2091 24.2091 38 22 38H10V30Z" fill="white" fillOpacity="0.5" />
                <rect x="6" y="10" width="4" height="28" fill="white" />
              </svg>
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none"></div>
           </div>
           <div>
              <h2 className="text-3xl font-black tracking-tighter text-gray-900 leading-none mb-2 italic text-blue-600">DOUBLE TEC</h2>
              <p className="text-[10px] font-black uppercase text-blue-600 tracking-[0.3em] opacity-60">DoubleErp Access Gateway</p>
           </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
           <div className="space-y-4">
              <div className="group transition-all">
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-4 mb-2 block">Login de Acesso</label>
                <div className="relative">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors">
                    <Users2 size={18} />
                  </div>
                  <input 
                    required
                    type="text" 
                    placeholder="usuário"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full bg-[#F5F5FA] border-none rounded-3xl py-5 pl-14 pr-6 text-sm font-bold focus:ring-4 focus:ring-blue-50 transition-all placeholder:text-gray-300"
                  />
                </div>
              </div>

              <div className="group transition-all">
                <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest pl-4 mb-2 block">Token Secreto</label>
                <div className="relative">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors">
                    <Zap size={18} />
                  </div>
                  <input 
                    required
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-[#F5F5FA] border-none rounded-3xl py-5 pl-14 pr-6 text-sm font-bold focus:ring-4 focus:ring-blue-50 transition-all placeholder:text-gray-300"
                  />
                </div>
              </div>
           </div>

           {error && (
             <motion.div initial={{opacity:0, y:-10}} animate={{opacity:1, y:0}} className="bg-red-50 text-red-600 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3">
                <AlertCircle size={16} />
                {error}
             </motion.div>
           )}

           <button 
             disabled={loading}
             className="w-full py-5 bg-black text-white rounded-3xl text-sm font-black uppercase tracking-[0.2em] shadow-2xl shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
           >
             {loading ? 'Validando...' : 'Iniciar Sessão'}
           </button>
        </form>

        <div className="pt-4 text-center">
           <p className="text-[9px] font-black text-gray-300 uppercase tracking-widest italic">© 2026 Double Tecnologia • ERP Nexus Pro v4.0</p>
        </div>
      </motion.div>
    </div>
  );
}

function InventoryCategoryBox({ title, count, color, icon: Icon }: any) {
  return (
    <div className="bg-white border border-gray-200 p-8 rounded-[28px] hover:scale-[1.02] transition-all shadow-sm group">
       <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:rotate-6 transition-transform", 
          color === 'blue' ? "bg-blue-100 text-blue-600" : 
          color === 'indigo' ? "bg-indigo-100 text-indigo-600" : "bg-rose-100 text-rose-600")}>
          <Icon size={28} />
       </div>
       <h4 className="font-black text-xl tracking-tighter">{title}</h4>
       <p className="text-sm font-medium text-gray-500 mt-1">{count} variações registradas</p>
    </div>
  );
}

function BuildsView({ products }: { products: any[] }) {
  const [activeTab, setActiveTab ] = useState('builder'); // 'builder' or 'saved'
  const [activeStep, setActiveStep] = useState(0);
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [buildName, setBuildName] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [builds, setBuilds] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const BUILD_STEPS = [
    { id: 'Processador', label: 'Processador', icon: Cpu },
    { id: 'Placa Mãe', label: 'Placa Mãe', icon: Monitor },
    { id: 'Memória RAM', label: 'Memória', icon: Zap },
    { id: 'Placa de Vídeo', label: 'Placa de Vídeo', icon: Gamepad2 },
    { id: 'Armazenamento', label: 'Armazenamento', icon: HardDrive },
    { id: 'Cooler', label: 'Cooler', icon: Snowflake },
    { id: 'Fonte', label: 'Fonte', icon: Plug },
    { id: 'Gabinete', label: 'Gabinete', icon: Layout },
    { id: 'Fans', label: 'Fans', icon: Wind },
    { id: 'Monitor', label: 'Monitor', icon: Monitor },
    { id: 'Periféricos', label: 'Extras', icon: Mouse },
  ];

  const fetchBuilds = () => {
    fetch('/api/pc-builds').then(res => res.json()).then(data => setBuilds(data));
  };

  useEffect(() => {
    fetchBuilds();
    fetch('/api/customers').then(res => res.json()).then(data => setCustomers(data));
  }, []);

  const currentStep = BUILD_STEPS[activeStep];
  const stepProducts = products.filter(p => {
    const pCat = (p.categoria_nome || '').toLowerCase();
    const sCat = currentStep.id.toLowerCase();
    
    // Fuzzy matching for categories
    const isMatch = pCat.includes(sCat) || sCat.includes(pCat) || 
                   (sCat === 'periféricos' && (pCat.includes('teclado') || pCat.includes('mouse') || pCat.includes('headset')));
    
    const matchesSearch = p.descricao.toLowerCase().includes(searchTerm.toLowerCase());
    return isMatch && matchesSearch && p.quantidade > 0;
  });

  const toggleItem = (product: any) => {
    const alreadySelected = selectedItems.find(i => i.id === product.id);
    if (alreadySelected) {
      setSelectedItems(selectedItems.filter(i => i.id !== product.id));
    } else {
      // Per category selection: usually one CPU, one Mobo, etc.
      // But we can allow multiple if it's RAM or Fans.
      const isMultipleAllowed = currentStep.id === 'Memória RAM' || currentStep.id === 'Fans' || currentStep.id === 'Armazenamento';
      
      if (isMultipleAllowed) {
        setSelectedItems([...selectedItems, { ...product, qty: 1, stepId: currentStep.id }]);
      } else {
        // Remove existing item from this step and add new
        const otherSteps = selectedItems.filter(i => i.stepId !== currentStep.id);
        setSelectedItems([...otherSteps, { ...product, qty: 1, stepId: currentStep.id }]);
      }
    }
  };

  const removeItem = (id: number) => {
    setSelectedItems(selectedItems.filter(i => i.id !== id));
  };

  const handleSaveBuild = async () => {
    if (!buildName || !selectedCustomerId) return alert("Defina o nome da build e o cliente.");
    if (selectedItems.length === 0) return alert("Adicione pelo menos um item.");

    const res = await fetch('/api/pc-builds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: buildName,
        cliente_id: parseInt(selectedCustomerId),
        itens: selectedItems.map(i => ({ produto_id: i.id, quantidade: i.qty, tipo: i.stepId }))
      })
    });

    if (res.ok) {
      alert("Configuração salva com sucesso!");
      setBuildName('');
      setSelectedCustomerId('');
      setSelectedItems([]);
      setActiveTab('saved');
      fetchBuilds();
    }
  };

  const handleDeleteBuild = async (id: number) => {
    if (confirm("Deseja remover este orçamento permanentemente?")) {
      await fetch(`/api/pc-builds/${id}`, { method: 'DELETE' });
      fetchBuilds();
    }
  };

  const handleDuplicateBuild = async (id: number) => {
    await fetch(`/api/pc-builds/${id}/duplicate`, { method: 'POST' });
    fetchBuilds();
  };

  const totalBuild = selectedItems.reduce((acc, item) => acc + (item.valor * item.qty), 0);
  const progress = (selectedItems.filter(item => BUILD_STEPS.some(s => s.id === item.stepId)).length / BUILD_STEPS.length) * 100;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F1F3F9]">
      {/* Kabum Header / Steps */}
      <div className="bg-white border-b px-10 py-6 shrink-0 z-10">
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-4">
             <button 
               onClick={() => setActiveTab('builder')}
               className={cn("px-6 py-2 rounded-xl text-sm font-black uppercase tracking-widest transition-all", activeTab === 'builder' ? "bg-black text-white" : "bg-gray-100 text-gray-500")}
             >
               Novo Projeto
             </button>
             <button 
               onClick={() => setActiveTab('saved')}
               className={cn("px-6 py-2 rounded-xl text-sm font-black uppercase tracking-widest transition-all", activeTab === 'saved' ? "bg-black text-white" : "bg-gray-100 text-gray-500")}
             >
               Montagens Salvas
             </button>
          </div>
          
          {activeTab === 'builder' && (
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Progresso</p>
                <p className="text-sm font-black text-blue-600 italic font-serif">{Math.round(progress)}%</p>
              </div>
              <div className="w-48 h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div initial={{width: 0}} animate={{width: `${Math.min(100, progress)}%`}} className="h-full bg-blue-600" />
              </div>
            </div>
          )}
        </div>

        {activeTab === 'builder' && (
          <div className="flex gap-8 overflow-x-auto pb-2 scrollbar-hide no-scrollbar">
            {BUILD_STEPS.map((step, index) => {
              const isSelected = selectedItems.some(i => i.stepId === step.id);
              return (
                <button
                  key={step.id}
                  onClick={() => setActiveStep(index)}
                  className={cn(
                    "flex flex-col items-center gap-2 group min-w-[100px] relative transition-all",
                    activeStep === index ? "text-blue-600" : "text-gray-400"
                  )}
                >
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center transition-all border-2",
                    activeStep === index ? "border-blue-600 bg-blue-50" : isSelected ? "border-green-500 bg-green-50 text-green-600" : "border-gray-100 group-hover:border-gray-200"
                  )}>
                    {isSelected ? <CheckCircle2 size={24} /> : <step.icon size={24} />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">{step.label}</span>
                  {activeStep === index && <motion.div layoutId="stepInd" className="absolute -bottom-2 w-full h-1 bg-blue-600 rounded-full" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        {activeTab === 'builder' ? (
          <>
            {/* Products List (Center) */}
            <div className="flex-1 overflow-y-auto p-10 space-y-6">
               <div className="flex justify-between items-center bg-white p-6 rounded-3xl border shadow-sm">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                      type="text" 
                      placeholder={`Buscar em ${currentStep.label}...`} 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div className="flex gap-2 ml-6 shrink-0">
                     <span className="px-5 py-3 bg-blue-50 text-blue-600 rounded-2xl text-[10px] font-black uppercase tracking-widest">{stepProducts.length} Opções</span>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
                  {stepProducts.map(p => {
                    const isSelected = selectedItems.some(i => i.id === p.id);
                    return (
                      <div 
                        key={p.id} 
                        className={cn(
                          "bg-white border-2 rounded-[32px] p-8 shadow-sm transition-all flex flex-col justify-between group h-[320px]",
                          isSelected ? "border-blue-600 shadow-blue-100 scale-[1.02]" : "border-transparent hover:border-gray-200"
                        )}
                      >
                         <div className="space-y-4">
                            <div className="flex justify-between items-start">
                               <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-black transition-colors">
                                  <currentStep.icon size={24} />
                               </div>
                               <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-lg text-[10px] font-black uppercase tracking-widest">Estoque: {p.quantidade}</span>
                            </div>
                            <h4 className="font-black text-lg leading-tight tracking-tight line-clamp-3 h-18">{p.descricao}</h4>
                            <div className="flex items-end gap-1">
                               <span className="text-xs font-black text-blue-600 uppercase mb-1">R$</span>
                               <p className="text-3xl font-black tracking-tighter text-blue-600">{p.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                            </div>
                         </div>
                         <button 
                           onClick={() => toggleItem(p)}
                           className={cn(
                             "w-full py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all mt-6",
                             isSelected ? "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white" : "bg-black text-white hover:bg-gray-800 shadow-lg shadow-black/10"
                           )}
                         >
                           {isSelected ? "Remover do Carrinho" : "Selecionar Peça"}
                         </button>
                      </div>
                    );
                  })}
                  {stepProducts.length === 0 && (
                    <div className="col-span-full py-20 bg-white/50 border-2 border-dashed border-gray-200 rounded-[40px] flex flex-col items-center justify-center text-gray-400 italic">
                       <ShoppingCart size={48} className="mb-4 opacity-20" />
                       <p className="font-bold">Nenhuma peça nesta categoria no momento.</p>
                       <button onClick={() => setSearchTerm('')} className="mt-4 text-blue-600 font-black uppercase text-[10px] tracking-widest hover:underline">Limpar Filtros</button>
                    </div>
                  )}
               </div>
            </div>

            {/* Sidebar Summary (Right) */}
            <div className="w-[450px] bg-white border-l p-10 flex flex-col shrink-0 relative z-20 shadow-2xl">
               <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black tracking-tighter italic font-serif">Minhas peças</h3>
                  <div className="px-4 py-1 bg-blue-100 text-blue-600 rounded-full text-[10px] font-black tracking-widest uppercase italic">{selectedItems.length} selecionadas</div>
               </div>

               <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
                  {BUILD_STEPS.map((step) => {
                    const item = selectedItems.find(i => i.stepId === step.id);
                    return (
                      <div key={step.id} className={cn("p-4 rounded-2xl border transition-all", item ? "bg-white border-blue-100 shadow-sm" : "bg-gray-50 border-transparent opacity-50")}>
                         <div className="flex items-center gap-3 mb-2">
                            <div className={cn("w-6 h-6 rounded flex items-center justify-center", item ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-400")}>
                               <step.icon size={12} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest">{step.label}</span>
                         </div>
                         {item ? (
                           <div className="flex justify-between items-end gap-4">
                              <p className="text-xs font-bold text-gray-900 truncate flex-1">{item.descricao}</p>
                              <div className="flex items-center gap-3">
                                <span className="text-xs font-black text-blue-600 font-mono">R$ {item.valor.toLocaleString('pt-BR')}</span>
                                <button onClick={() => removeItem(item.id)} className="text-gray-300 hover:text-red-500 transition-colors"><X size={14} /></button>
                              </div>
                           </div>
                         ) : (
                           <p className="text-[10px] text-gray-300 italic">Nenhum item selecionado</p>
                         )}
                      </div>
                    );
                  })}
               </div>

               <div className="pt-8 mt-8 border-t space-y-6">
                  <div className="space-y-4">
                    <input 
                      placeholder="Identificação do PC (Ex: Build do João)" 
                      value={buildName}
                      onChange={e => setBuildName(e.target.value)}
                      className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                    />
                    <select 
                      value={selectedCustomerId}
                      onChange={e => setSelectedCustomerId(e.target.value)}
                      className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black"
                    >
                      <option value="">Selecione o Cliente...</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>
                  </div>
                  
                  <div className="bg-black text-white p-8 rounded-[32px] shadow-2xl shadow-blue-200">
                    <div className="flex justify-between items-end mb-1">
                       <p className="text-[10px] font-black uppercase opacity-50 tracking-widest italic">Valor Total da Build</p>
                       <p className="text-[10px] font-black uppercase text-blue-400 tracking-widest italic">Estimativa</p>
                    </div>
                    <p className="text-4xl font-black tracking-tighter italic font-serif">R$ {totalBuild.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>

                  <div className="flex gap-4">
                     <button 
                       onClick={() => setActiveStep(prev => Math.max(0, prev - 1))}
                       disabled={activeStep === 0}
                       className="p-5 bg-gray-100 hover:bg-gray-200 rounded-2xl text-gray-500 transition-all disabled:opacity-20"
                     >
                       <ChevronLeft size={24} />
                     </button>
                     {activeStep < BUILD_STEPS.length - 1 ? (
                       <button 
                         onClick={() => setActiveStep(prev => prev + 1)}
                         className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-[24px] font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-100 transition-all flex items-center justify-center gap-3"
                       >
                         Próximo Passo
                         <ChevronRight size={18} />
                       </button>
                     ) : (
                       <button 
                        onClick={handleSaveBuild}
                        className="flex-1 py-5 bg-black hover:bg-gray-800 text-white rounded-[24px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-black/20 transition-all flex items-center justify-center gap-3"
                       >
                         Finalizar e Salvar
                         <PlusCircle size={18} />
                       </button>
                     )}
                  </div>
               </div>
            </div>
          </>
        ) : (
          <div className="flex-1 p-10 overflow-y-auto space-y-8 bg-white">
            <div className="flex justify-between items-center bg-[#F1F3F9] p-10 rounded-[40px] border">
               <div>
                  <h3 className="text-3xl font-black tracking-tighter">Histórico de Montagens</h3>
                  <p className="text-sm text-gray-400 font-medium">Consulte e gerencie orçamentos salvos.</p>
               </div>
               <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-xl">
                  <Cpu size={32} />
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
               {builds.map(b => (
                 <div key={b.id} className="bg-white border rounded-[40px] p-8 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-gray-50 rounded-full translate-x-16 -translate-y-16 group-hover:bg-blue-50 transition-colors -z-0" />
                    <div className="relative z-10">
                       <h4 className="text-2xl font-black tracking-tighter mb-2">{b.nome}</h4>
                       <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-8 italic">{b.cliente_nome || 'Sem Cliente'}</p>
                       
                       <div className="flex justify-between items-end border-t pt-8">
                          <div>
                             <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 italic">Venda Estimada</p>
                             <p className="text-2xl font-black tracking-tighter italic font-serif">R$ {(b.valor_total_centavos / 100).toLocaleString('pt-BR')}</p>
                          </div>
                          <div className="flex gap-2">
                             <button onClick={() => handleDuplicateBuild(b.id)} className="p-3 bg-gray-50 text-gray-400 hover:bg-black hover:text-white rounded-2xl transition-all shadow-sm"><Copy size={18}/></button>
                             <button onClick={() => handleDeleteBuild(b.id)} className="p-3 bg-red-50 text-red-500 hover:bg-red-600 hover:text-white rounded-2xl transition-all shadow-sm"><Trash2 size={18}/></button>
                          </div>
                       </div>
                    </div>
                 </div>
               ))}
               {builds.length === 0 && (
                 <div className="col-span-full py-20 text-center opacity-20 filter grayscale">
                    <Monitor size={64} className="mx-auto mb-4" />
                    <p className="font-black text-[10px] uppercase tracking-[0.3em]">Nenhuma Build Salva</p>
                 </div>
               )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
function SettingsView({ user }: { user: any }) {
  const [activeTab, setActiveTab] = useState('geral');
  const [password, setPassword] = useState('');
  const [logs, setLogs] = useState<any[]>([]);

  // Maquininhas state
  const [maquinas, setMaquinas] = useState<any[]>([]);
  const [newMaq, setNewMaq] = useState({ nome: '', taxa_credito: 0, taxa_debito: 0 });

  // Metas state
  const [configs, setConfigs] = useState({ qtd_membros: 1, meta_lucro_membro: 5000 });

  // Estorno state
  const [recentSales, setRecentSales] = useState<any[]>([]);

  const fetchLogs = async () => {
    const res = await fetch('/api/logs');
    setLogs(await res.json());
  };

  const fetchMaquinas = async () => {
    const res = await fetch('/api/maquininhas');
    setMaquinas(await res.json());
  };

  const fetchConfigs = async () => {
    const res = await fetch('/api/settings/configs');
    const data = await res.json();
    if (data.qtd_membros || data.meta_lucro_membro) {
      setConfigs({
        qtd_membros: parseInt(data.qtd_membros || 1),
        meta_lucro_membro: parseFloat(data.meta_lucro_membro || 5000)
      });
    }
  };

  const fetchRecentSales = async () => {
    // Busca vendas recentes (últimos 7 dias ou parecido)
    const res = await fetch('/api/sales/report');
    const data = await res.json();
    setRecentSales(data);
  };

  useEffect(() => {
    if (activeTab === 'auditoria') fetchLogs();
    if (activeTab === 'maquininhas') fetchMaquinas();
    if (activeTab === 'metas') fetchConfigs();
    if (activeTab === 'estorno') fetchRecentSales();
  }, [activeTab]);

  const handleClearCache = async () => {
    const res = await fetch('/api/settings/clear-cache', { method: 'POST' });
    const data = await res.json();
    alert(data.message);
  };

  const handleReset = async () => {
    if (!password) return alert("Digite a senha de administrador!");
    const res = await fetch('/api/settings/reset-inventory', { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      alert("Estoque zerado com sucesso!");
      window.location.reload();
    } else {
      alert("Falha na operação. Senha incorreta.");
    }
  };

  const handleCleanGhosts = async () => {
    const res = await fetch('/api/inventory/clean-ghosts', { method: 'POST' });
    if (res.ok) alert("Estoque fantasma limpo com sucesso!");
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
       const text = event.target?.result as string;
       const lines = text.split('\n');
       const headers = lines[0].split(/[;,]/).map(h => h.trim().toUpperCase());
       
       const mapped = lines.slice(1).filter(l => l.trim().length > 0).map(line => {
          const values = line.split(/[;,]/);
          const obj: any = {};
          headers.forEach((h, i) => {
             const val = values[i]?.trim();
             if (h.includes('DESCRI') || h.includes('PRODUTO') || h.includes('NOME')) obj.descricao = val;
             if (h.includes('PRECO') || h.includes('VALOR') || h.includes('PREÇO')) obj.valor_unitario = parseFloat(val?.replace('R$', '').replace(/\s+/g,'').replace(',', '.') || '0');
             if (h.includes('QTD') || h.includes('QUANTIDADE') || h.includes('ESTOQUE')) obj.quantidade = parseInt(val || '0');
             if (h.includes('CATEGORIA') || h.includes('TIPO')) obj.categoria = val;
          });
          return obj;
       });

       if (!mapped.length || !mapped[0].descricao) {
         return alert("Formato não reconhecido. Use colunas: NOME, VALOR, QUANTIDADE, CATEGORIA separadas por vírgula ou ponto e vírgula.");
       }

       if (confirm(`Achei ${mapped.length} produtos. Importar agora?`)) {
          const res = await fetch('/api/inventory/import', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ produtos: mapped })
          });
          if (res.ok) {
             alert('Importação concluída com sucesso!');
             window.location.reload();
          } else {
             alert('Erro na importação.');
          }
       }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = async () => {
    const res = await fetch('/api/inventory/export');
    const data = await res.json();
    if (data.length === 0) return alert("Nenhum dado para exportar.");
    
    // Add BOM for windows excel correctly parsing UTF-8
    const BOM = "\uFEFF"; 
    const headers = ['Produto', 'Valor', 'Quantidade', 'Categoria'];
    const csvContent = BOM + [
       headers.join(';'),
       ...data.map((row: any) => 
           [row.Produto, row.Valor, row.Quantidade, row.Categoria].join(';')
       )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Planilha_Double_Estoque.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-10 space-y-10 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black tracking-tighter">Configurações do Sistema</h2>
      </div>

      <div className="flex gap-4 border-b pb-4 overflow-x-auto">
        {['geral', 'maquininhas', 'metas', 'auditoria', 'importacao', 'estorno', 'usuários'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn("px-4 py-2 font-bold text-sm uppercase tracking-widest rounded-xl transition-all whitespace-nowrap", activeTab === tab ? "bg-black text-white" : "bg-gray-100 hover:bg-gray-200")}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'geral' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border p-10 rounded-[32px] space-y-6">
            <h3 className="font-black text-xl tracking-tighter">Memória do Cupinxa</h3>
            <p className="text-sm text-gray-500 font-medium">Limpa o cache de respostas e contexto da Inteligência Artificial.</p>
            <button onClick={handleClearCache} className="w-full py-4 bg-gray-100 hover:bg-black hover:text-white rounded-2xl font-bold transition-all">Limpar Cache Agora</button>
          </div>

          <div className="bg-white border p-10 rounded-[32px] space-y-6">
            <h3 className="font-black text-xl tracking-tighter">Limpeza de Sistema</h3>
            <p className="text-sm text-gray-500 font-medium">Remover produtos com estoque zero (Estoque fantasma).</p>
            <button onClick={handleCleanGhosts} className="w-full py-4 bg-gray-100 hover:bg-black hover:text-white rounded-2xl font-bold transition-all">Limpar Fantasmas 👻</button>
          </div>

          <div className="bg-white border p-10 rounded-[32px] space-y-6 md:col-span-2">
            <h3 className="font-black text-xl tracking-tighter text-red-600 italic font-serif">☢️ Zona de Perigo</h3>
            <p className="text-sm text-gray-500 font-medium">Zerar todo o estoque físico. Esta ação é irreversível.</p>
            <input 
              type="password" 
              placeholder="Senha Admin" 
              className="w-full p-4 bg-red-50/50 rounded-2xl border border-red-100"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button onClick={handleReset} className="w-full py-4 bg-red-600 text-white rounded-2xl font-bold shadow-xl shadow-red-200">Zerar Estoque Completo</button>
          </div>
        </div>
      )}

      {activeTab === 'maquininhas' && (
        <div className="bg-white border p-10 rounded-[32px] space-y-8">
          <h3 className="font-black text-xl tracking-tighter">Cadastro de Maquininhas</h3>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-xs font-bold text-gray-400">Nome</label>
              <input value={newMaq.nome} onChange={e=>setNewMaq({...newMaq, nome: e.target.value})} className="w-full mt-1 p-3 bg-gray-50 border rounded-xl" />
            </div>
            <div className="w-32">
              <label className="text-xs font-bold text-gray-400">Taxa C. (%)</label>
              <input type="number" value={newMaq.taxa_credito} onChange={e=>setNewMaq({...newMaq, taxa_credito: parseFloat(e.target.value)})} className="w-full mt-1 p-3 bg-gray-50 border rounded-xl" />
            </div>
            <div className="w-32">
              <label className="text-xs font-bold text-gray-400">Taxa D. (%)</label>
              <input type="number" value={newMaq.taxa_debito} onChange={e=>setNewMaq({...newMaq, taxa_debito: parseFloat(e.target.value)})} className="w-full mt-1 p-3 bg-gray-50 border rounded-xl" />
            </div>
            <button 
              onClick={async () => {
                await fetch('/api/maquininhas', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(newMaq)});
                setNewMaq({nome:'', taxa_credito:0, taxa_debito:0});
                fetchMaquinas();
              }}
              className="py-3 px-6 bg-black text-white font-bold rounded-xl h-[46px]"
            >Add</button>
          </div>
          <div className="space-y-4 pt-6 border-t">
             {maquinas.map((m: any) => (
               <div key={m.id} className="flex justify-between items-center bg-gray-50 p-4 border rounded-2xl">
                  <p className="font-bold">{m.nome}</p>
                  <p className="font-mono text-sm text-gray-500">Cred: {m.taxa_credito_percentual}% | Deb: {m.taxa_debito_percentual}%</p>
               </div>
             ))}
             {maquinas.length === 0 && <p className="text-gray-400 font-medium">Nenhuma maquininha cadastrada</p>}
          </div>
        </div>
      )}

      {activeTab === 'metas' && (
        <div className="bg-white border p-10 rounded-[32px] space-y-6">
          <h3 className="font-black text-xl tracking-tighter">Metas e Equipe</h3>
          <div className="grid grid-cols-2 gap-6">
             <div>
                <label className="text-xs font-bold text-gray-400">Número de Sócios (Equipe)</label>
                <input type="number" value={configs.qtd_membros} onChange={e=>setConfigs({...configs, qtd_membros: parseInt(e.target.value)})} className="w-full mt-1 p-4 bg-gray-50 border rounded-2xl" />
             </div>
             <div>
                <label className="text-xs font-bold text-gray-400">Meta Mensal (Lucro/Pessoa)</label>
                <input type="number" value={configs.meta_lucro_membro} onChange={e=>setConfigs({...configs, meta_lucro_membro: parseFloat(e.target.value)})} className="w-full mt-1 p-4 bg-gray-50 border rounded-2xl" />
             </div>
          </div>
          <button 
            onClick={async () => {
               await fetch('/api/settings/configs', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({configs}) });
               alert('Configurações salvas!');
            }} 
            className="w-full py-4 bg-black text-white rounded-2xl font-bold mt-4"
          >
            Salvar Configurações
          </button>
        </div>
      )}

      {activeTab === 'auditoria' && (
        <div className="bg-white border rounded-[32px] overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b text-[10px] uppercase tracking-widest text-gray-400">
              <tr>
                <th className="px-6 py-4">Data/Hora</th>
                <th className="px-6 py-4">Ação</th>
                <th className="px-6 py-4">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((L, i) => (
                <tr key={i}>
                  <td className="px-6 py-4 text-xs font-mono">{new Date(L.data_log).toLocaleString('pt-BR')}</td>
                  <td className="px-6 py-4 text-sm font-bold">{L.acao}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{L.detalhes}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={3} className="p-8 text-center text-sm text-gray-500">Nenhum log encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'importacao' && (
        <div className="bg-white border p-10 rounded-[32px] space-y-6 text-center">
          <h3 className="font-black text-xl tracking-tighter">Importar / Exportar Estoque</h3>
          <p className="text-sm text-gray-500 font-medium">Upload de arquivo CSV com os produtos via importador automático ou exporte a atual base.</p>
          <div className="flex flex-col gap-4 items-center mt-6 border-t pt-6">
            <div>
              <p className="font-bold mb-2">📥 Importar:</p>
              <input type="file" accept=".csv" onChange={handleImportCSV} className="p-4 bg-gray-50 border rounded-2xl w-full max-w-sm cursor-pointer" />
            </div>
            <div className="w-full max-w-sm">
               <p className="font-bold mb-2">📤 Exportar:</p>
               <button onClick={handleExportCSV} className="w-full py-4 text-white bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold transition-all shadow-lg shadow-blue-200">
                  Exportar CSV do Estoque Atual
               </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'estorno' && (
        <div className="bg-white border p-10 rounded-[32px] space-y-6">
          <h3 className="font-black text-xl tracking-tighter">⏪ Estorno de Vendas</h3>
          <p className="text-sm text-gray-500 font-medium">Selecione uma venda recente para reverter. Isso devolverá produtos ao estoque.</p>
          <div className="space-y-4">
             {recentSales.map(s => (
               <div key={s.id} className="flex justify-between items-center p-4 bg-gray-50 border rounded-2xl">
                 <div>
                   <p className="font-bold">Venda #{s.id} - {s.cliente}</p>
                   <p className="text-xs text-gray-500 font-mono mt-1">Total: R$ {s.valor_total.toLocaleString('pt-BR')} | {new Date(s.data_venda).toLocaleString('pt-BR')}</p>
                 </div>
                 <button 
                   onClick={async () => {
                     if (confirm("Tem certeza que deseja estornar esta venda? Todas as quantidades voltarão ao estoque.")) {
                        const res = await fetch('/api/settings/rollback-sale', {
                          method: 'POST',
                          headers: {'Content-Type': 'application/json'},
                          body: JSON.stringify({ venda_id: s.id })
                        });
                        if (res.ok) {
                          alert("Venda estornada com sucesso!");
                          fetchRecentSales();
                        } else {
                          alert("Erro ao estornar venda.");
                        }
                     }
                   }}
                   className="py-2 px-4 bg-red-600 text-white font-bold rounded-xl text-sm"
                 >
                   Reverter Venda
                 </button>
               </div>
             ))}
             {recentSales.length === 0 && <p className="text-gray-400 font-medium">Nenhuma venda encontrada.</p>}
          </div>
        </div>
      )}

      {activeTab === 'usuários' && <UserManagement user={user} />}
    </div>
  );
}
function CustomersView({ initialShowModal, onModalClose }: { initialShowModal?: boolean, onModalClose?: () => void }) { 
  const [customers, setCustomers] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (initialShowModal) {
      setShowModal(true);
      if (onModalClose) onModalClose();
    }
  }, [initialShowModal]);

  const [newCustomer, setNewCustomer] = useState({ nome: '', cpf: '', telefone: '' });

  const fetchCustomers = () => {
    fetch('/api/customers').then(res => res.json()).then(data => setCustomers(data));
  };

  const handleDelete = async (id: number) => {
    if (confirm("Tem certeza que deseja excluir este cliente?")) {
      await fetch(`/api/customers/${id}`, { method: 'DELETE' });
      fetchCustomers();
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleAdd = async () => {
    if (!newCustomer.nome) return;
    await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCustomer)
    });
    setNewCustomer({ nome: '', cpf: '', telefone: '' });
    setShowModal(false);
    fetchCustomers();
  };

  return (
    <div className="p-10 space-y-10 max-w-7xl mx-auto">
       <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black tracking-tighter">Gestão de Clientes</h2>
          <p className="text-sm text-gray-500 font-medium">Histórico de compras e ranking de fidelidade.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-black text-white px-6 py-3 rounded-2xl text-sm font-bold flex items-center gap-2"
        >
          <Plus size={18} />
          Novo Cadastro
        </button>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] p-10 w-full max-w-md space-y-6">
            <h3 className="text-2xl font-black tracking-tighter">Cadastrar Cliente</h3>
            <input 
              placeholder="Nome Completo" 
              className="w-full p-4 bg-gray-100 rounded-2xl" 
              value={newCustomer.nome} 
              onChange={e => setNewCustomer({...newCustomer, nome: e.target.value})} 
            />
            <input 
              placeholder="CPF" 
              className="w-full p-4 bg-gray-100 rounded-2xl" 
              value={newCustomer.cpf} 
              onChange={e => setNewCustomer({...newCustomer, cpf: e.target.value})} 
            />
            <input 
              placeholder="Telefone" 
              className="w-full p-4 bg-gray-100 rounded-2xl" 
              value={newCustomer.telefone} 
              onChange={e => setNewCustomer({...newCustomer, telefone: e.target.value})} 
            />
            <div className="flex gap-4">
              <button 
                onClick={() => handleAdd()} 
                className="flex-1 py-4 bg-black text-white rounded-2xl font-bold"
              >
                Salvar
              </button>
              <button 
                onClick={() => setShowModal(false)}
                className="flex-1 py-4 bg-gray-100 rounded-2xl font-bold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {customers.map(c => (
          <div key={c.id} className="bg-white border border-gray-200 p-8 rounded-[32px] shadow-sm relative group">
            <button 
              onClick={() => handleDelete(c.id)}
              className="absolute top-6 right-6 p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
            >
              <Trash2 size={16}/>
            </button>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center font-black">
                {c.nome.substring(0, 2).toUpperCase()}
              </div>
              <h3 className="font-bold text-lg">{c.nome}</h3>
            </div>
            <div className="space-y-2 mb-8">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">CPF: {c.cpf || 'N/A'}</p>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">TEL: {c.telefone || 'N/A'}</p>
            </div>
            <button className="w-full py-3 bg-gray-50 hover:bg-black hover:text-white rounded-xl text-xs font-black uppercase transition-all">Ver Histórico</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SalesListView() {
  const [sales, setSales] = useState<any[]>([]);
  const [filter, setFilter] = useState({ start: '', end: '', vendor: '' });

  const fetchSales = async () => {
    let url = '/api/sales/report';
    if (filter.start || filter.end || filter.vendor) {
      const params = new URLSearchParams();
      if (filter.start) params.append('start', filter.start);
      if (filter.end) params.append('end', filter.end);
      if (filter.vendor) params.append('vendor', filter.vendor);
      url += `?${params.toString()}`;
    }
    const res = await fetch(url);
    setSales(await res.json());
  };

  useEffect(() => {
    fetchSales();
  }, [filter]);

  const [expandedSale, setExpandedSale] = useState<number | null>(null);

  return (
    <div className="p-10 space-y-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black tracking-tighter">Relatórios de Vendas</h2>
          <p className="text-sm text-gray-500 font-medium">Acompanhamento detalhado de todas as transações e pagamentos.</p>
        </div>
        <div className="flex gap-4">
           <input type="date" value={filter.start} onChange={e => setFilter({...filter, start: e.target.value})} className="px-3 py-2 bg-white border rounded-xl text-xs font-bold" />
           <input type="date" value={filter.end} onChange={e => setFilter({...filter, end: e.target.value})} className="px-3 py-2 bg-white border rounded-xl text-xs font-bold" />
           <input placeholder="Filtrar Vendedor" value={filter.vendor} onChange={e => setFilter({...filter, vendor: e.target.value})} className="px-3 py-2 bg-white border rounded-xl text-xs font-bold" />
        </div>
      </div>

      <div className="bg-white border rounded-[32px] overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b text-[10px] uppercase tracking-widest text-gray-400 font-black">
              <th className="px-8 py-5">ID / Data</th>
              <th className="px-8 py-5">Cliente / Vendedor</th>
              <th className="px-8 py-5">Forma Pgto</th>
              <th className="px-8 py-5 text-right">Valor Total</th>
              <th className="px-8 py-5 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sales.map(s => (
              <React.Fragment key={s.id}>
                <tr className={cn("hover:bg-gray-50/50 transition-colors", expandedSale === s.id ? "bg-blue-50/30" : "")}>
                  <td className="px-8 py-5">
                    <p className="font-bold text-sm">#{s.id}</p>
                    <p className="text-[10px] font-mono text-gray-400">{new Date(s.data_venda).toLocaleString('pt-BR')}</p>
                  </td>
                  <td className="px-8 py-5">
                    <p className="font-bold text-sm">{s.cliente}</p>
                    <p className="text-[10px] font-black uppercase text-blue-600 tracking-tighter">{s.vendedor}</p>
                  </td>
                  <td className="px-8 py-5">
                    <p className="text-xs font-medium text-gray-600 line-clamp-1 max-w-[200px]">{s.forma_pagamento}</p>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <p className="font-black text-sm text-gray-900">R$ {s.valor_total.toLocaleString('pt-BR')}</p>
                    {s.desconto > 0 && <p className="text-[10px] text-red-400 font-bold italic line-through">- R$ {s.desconto.toLocaleString('pt-BR')}</p>}
                  </td>
                  <td className="px-8 py-5">
                    <button 
                      onClick={() => setExpandedSale(expandedSale === s.id ? null : s.id)}
                      className="p-2 hover:bg-white rounded-lg transition-all text-gray-400 hover:text-black border border-transparent hover:border-gray-200"
                    >
                      {expandedSale === s.id ? <X size={16}/> : <ChevronRight size={16}/>}
                    </button>
                  </td>
                </tr>
                {expandedSale === s.id && (
                  <tr className="bg-gray-50/50">
                    <td colSpan={5} className="px-20 py-10">
                      <div className="grid grid-cols-2 gap-12">
                        <div>
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4 px-2">Detalhamento Financeiro</h4>
                          <div className="space-y-3">
                            {s.pagamentos && s.pagamentos.length > 0 ? (
                              s.pagamentos.map((p: any, idx: number) => (
                                <div key={idx} className="bg-white border p-4 rounded-[20px] flex justify-between items-center shadow-sm">
                                  <div>
                                    <p className="text-xs font-bold text-gray-900">{p.metodo}</p>
                                    {p.maquina_nome && <p className="text-[10px] font-bold text-blue-500 uppercase mt-0.5 tracking-tighter">Maquininha: {p.maquina_nome}</p>}
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm font-black text-gray-900">R$ {p.valor.toLocaleString('pt-BR')}</p>
                                    {p.valor_liquido !== p.valor && (
                                      <p className="text-[9px] font-bold text-green-600 uppercase tracking-tighter mt-0.5">Líquido: R$ {p.valor_liquido.toLocaleString('pt-BR')}</p>
                                    )}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-gray-400 italic font-medium px-2">Informações detalhadas de pagamento não disponíveis para esta venda antiga.</p>
                            )}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-4 px-2">Produtos Vendidos</h4>
                          <div className="space-y-2">
                            {s.itens?.map((it: any, idx: number) => (
                              <div key={idx} className="bg-white border p-4 rounded-[20px] flex justify-between items-center shadow-sm">
                                <div>
                                  <p className="text-xs font-bold text-gray-900">{it.quantidade}x {it.descricao}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-black text-blue-600">R$ {(it.valor_unitario_centavos / 100).toLocaleString('pt-BR')}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan={5} className="p-20 text-center">
                  <BarChart3 size={48} className="mx-auto mb-4 text-gray-200" />
                  <p className="font-black text-sm text-gray-400 uppercase tracking-widest">Nenhuma venda encontrada no filtro selecionado</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FinanceView({ summary }: { summary: any }) { 
  const [activeTab, setActiveTab ] = useState('dre');
  const [dre, setDre] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [caixaHistory, setCaixaHistory] = useState<any[]>([]);
  const [newExpense, setNewExpense] = useState({ descricao: '', valor: 0, vencimento: new Date().toISOString().split('T')[0] });
  
  const currentYear = new Date().getFullYear();

  const fetchData = async () => {
    if (activeTab === 'dre') {
      const res = await fetch(`/api/finance/dre?year=${currentYear}`);
      setDre(await res.json());
    } else if (activeTab === 'despesas') {
      const res = await fetch('/api/finance/expenses');
      setExpenses(await res.json());
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handlePay = async (id: number) => {
    await fetch(`/api/finance/expenses/${id}/pay`, { method: 'PUT' });
    fetchData();
  };

  const handleDeleteExpense = async (id: number) => {
    if (confirm("Deseja remover este registro?")) {
      await fetch(`/api/finance/expenses/${id}`, { method: 'DELETE' });
      fetchData();
    }
  };

  const handleAddExpense = async () => {
    if (!newExpense.descricao || newExpense.valor <= 0) return;
    await fetch('/api/finance/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newExpense)
    });
    setNewExpense({ descricao: '', valor: 0, vencimento: new Date().toISOString().split('T')[0] });
    fetchData();
  };

  return (
    <div className="p-10 space-y-10 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black tracking-tighter">Financeiro Estruturado</h2>
        <div className="flex bg-white border border-gray-200 p-1 rounded-2xl gap-1">
          {['dre', 'despesas', 'caixa'].map(tab => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)}
              className={cn("px-6 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all", activeTab === tab ? "bg-black text-white" : "text-gray-400 hover:text-black")}
            >
              {tab === 'dre' ? 'DRE Anual' : tab === 'despesas' ? 'Controle de Despesas' : 'Fluxo de Caixa'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white border border-gray-200 p-8 rounded-[32px] shadow-sm">
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 font-mono">Disponibilidade (Caixa)</p>
          <p className="text-4xl font-black tracking-tight mb-2">R$ {summary?.saldoCaixa?.toLocaleString('pt-BR') || '0,00'}</p>
          <span className="px-3 py-1 bg-green-50 text-green-700 text-[10px] font-black rounded-lg">FÍSICO + BANCOS</span>
        </div>
        <div className="bg-white border border-gray-200 p-8 rounded-[32px] shadow-sm">
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 font-mono">Capital Imobilizado</p>
          <p className="text-4xl font-black tracking-tight mb-2">R$ {summary?.custoEstoque?.toLocaleString('pt-BR') || '0,00'}</p>
          <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-black rounded-lg">ESTOQUE ATUAL</span>
        </div>
        <div className="bg-white border border-gray-200 p-8 rounded-[32px] shadow-sm">
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 font-mono">Lucratividade Período</p>
          <p className="text-4xl font-black tracking-tight mb-2 text-blue-600">R$ {summary?.lucroMes?.toLocaleString('pt-BR') || '0,00'}</p>
          <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-black rounded-lg">RESULTADO LÍQUIDO</span>
        </div>
      </div>

      {activeTab === 'dre' && (
        <div className="bg-white border rounded-[32px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-8 bg-gray-50 border-b flex justify-between items-center">
            <h3 className="font-black text-xl tracking-tighter">Demonstrativo de Resultado (DRE {currentYear})</h3>
            <span className="text-[10px] font-black text-gray-400 uppercase">Valores em Reais (BRL)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase text-gray-400 tracking-widest border-b">
                  <th className="px-8 py-5">Mês</th>
                  <th className="px-8 py-5">Receita Bruta</th>
                  <th className="px-8 py-5">CMV (Custo)</th>
                  <th className="px-8 py-5">Despesas Op.</th>
                  <th className="px-8 py-5">Lucro Líquido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dre.map(m => (
                  <tr key={m.mes} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-8 py-5 font-black">{m.mes}</td>
                    <td className="px-8 py-5 font-bold text-green-600 italic">R$ {m['Receita Total'].toLocaleString('pt-BR')}</td>
                    <td className="px-8 py-5 font-medium text-red-500">R$ {m['Custo Produtos (CMV)'].toLocaleString('pt-BR')}</td>
                    <td className="px-8 py-5 font-medium text-gray-500">R$ {(m['Despesas'] || 0).toLocaleString('pt-BR')}</td>
                    <td className="px-8 py-5 font-black text-blue-600 bg-blue-50/20 shadow-inner">R$ {m['Lucro Líquido'].toLocaleString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'despesas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
           <div className="bg-white border p-10 rounded-[32px] h-fit space-y-6">
              <h3 className="font-black text-xl tracking-tighter italic">Lançar Despesa</h3>
              <div className="space-y-4">
                 <div>
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Descrição</label>
                    <input value={newExpense.descricao} onChange={e=>setNewExpense({...newExpense, descricao: e.target.value})} className="w-full mt-1 p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black" placeholder="Ex: Aluguel, Luz, Internet..." />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Valor</label>
                        <input type="number" value={newExpense.valor} onChange={e=>setNewExpense({...newExpense, valor: parseFloat(e.target.value)})} className="w-full mt-1 p-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-black" />
                    </div>
                    <div>
                        <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Vencimento</label>
                        <input type="date" value={newExpense.vencimento} onChange={e=>setNewExpense({...newExpense, vencimento: e.target.value})} className="w-full mt-1 p-4 bg-gray-50 border-none rounded-2xl text-[10px] font-bold focus:ring-2 focus:ring-black" />
                    </div>
                 </div>
                 <button onClick={handleAddExpense} className="w-full py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/10 transition-all hover:scale-[1.02] active:scale-95">Salvar Lançamento</button>
              </div>
           </div>

           <div className="lg:col-span-2 bg-white border rounded-[32px] overflow-hidden">
             <div className="p-8 border-b bg-gray-50 flex justify-between items-center">
                <h3 className="font-black text-xl tracking-tighter">Histórico de Contas</h3>
                <span className="px-3 py-1 bg-white border rounded-lg text-[10px] font-black uppercase">{expenses.length} Registros</span>
             </div>
             <div className="max-h-[600px] overflow-y-auto no-scrollbar">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-white border-b z-10">
                    <tr className="text-[10px] font-black uppercase text-gray-400 tracking-widest">
                      <th className="px-8 py-4">Vencimento</th>
                      <th className="px-8 py-4">Descrição</th>
                      <th className="px-8 py-4">Status</th>
                      <th className="px-8 py-4 text-right">Valor</th>
                      <th className="px-8 py-4 w-20"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {expenses.map(ex => (
                      <tr key={ex.id} className="hover:bg-gray-50/50">
                        <td className="px-8 py-4">
                          <p className="text-xs font-bold text-gray-900">{new Date(ex.data_vencimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</p>
                        </td>
                        <td className="px-8 py-4 font-medium text-sm">{ex.descricao}</td>
                        <td className="px-8 py-4">
                          <span className={cn("px-2 py-1 rounded text-[10px] font-black uppercase", ex.status === 'Pago' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                            {ex.status}
                          </span>
                        </td>
                        <td className="px-8 py-4 text-right font-black">R$ {(ex.valor_centavos/100).toLocaleString('pt-BR')}</td>
                        <td className="px-8 py-4 flex gap-2 justify-end">
                          {ex.status === 'Pendente' && (
                            <button onClick={()=>handlePay(ex.id)} className="p-2 bg-green-50 text-green-600 hover:bg-green-600 hover:text-white rounded-lg transition-all" title="Marcar como Pago"><Check size={16}/></button>
                          )}
                          <button onClick={()=>handleDeleteExpense(ex.id)} className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all" title="Remover"><Trash2 size={16}/></button>
                        </td>
                      </tr>
                    ))}
                    {expenses.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-gray-400 italic font-medium">Nenhuma despesa cadastrada.</td></tr>}
                  </tbody>
                </table>
             </div>
           </div>
        </div>
      )}

      {activeTab === 'caixa' && <PlaceholderView title="Fluxo de Caixa" color="emerald" />}
    </div>
  );
}

function PlaceholderView({ title, color }: any) {
  return (
    <div className="h-full flex flex-col items-center justify-center p-20 text-center">
       <div className={cn("w-24 h-24 rounded-[32px] flex items-center justify-center mb-8 rotate-3 shadow-2xl", 
          color === 'emerald' ? "bg-emerald-500 shadow-emerald-200" : 
          color === 'amber' ? "bg-amber-500 shadow-amber-200" : "bg-purple-500 shadow-purple-200 text-white")}>
         <Settings size={48} className="text-white" />
       </div>
       <h2 className="text-4xl font-black tracking-tighter mb-4 italic font-serif">Módulo de {title}.</h2>
       <p className="text-gray-500 font-medium max-w-sm">Este recurso está sendo migrado do sistema Streamlit para a nova arquitetura React Nexus.</p>
       <div className="mt-10 flex gap-4">
          <div className="w-2.5 h-2.5 bg-gray-200 rounded-full animate-bounce" />
          <div className="w-2.5 h-2.5 bg-gray-200 rounded-full animate-bounce delay-100" />
          <div className="w-2.5 h-2.5 bg-gray-200 rounded-full animate-bounce delay-200" />
       </div>
    </div>
  );
}

// --- CUPINXA AI COMPONENTS ---

function CupinxaChat({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: 'Olá! Sou o Cupinxa, assistente inteligente da Double Tecnologia. Como posso ajudar com o seu ERP hoje?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userText = input;
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: userText,
          context: {
            activeTab: 'Migração ERP'
          }
        })
      });
      
      const data = await res.json();
      
      setMessages(prev => [...prev, { role: 'ai', text: data.response || "Desculpe, tive um problema ao processar seu pedido." }]);
    } catch (error) {
      console.error("Gemini Error:", error);
      setMessages(prev => [...prev, { role: 'ai', text: "Erro na conexão com o cérebro da IA. Verifique se o servidor está online." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" 
          />
          <motion.div 
            initial={{ x: 500 }}
            animate={{ x: 0 }}
            exit={{ x: 500 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-[-20px_0_60px_rgba(0,0,0,0.1)] z-50 flex flex-col border-l border-gray-100"
          >
             <div className="p-8 border-b border-gray-50 flex items-center justify-between bg-black text-white">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/10 rounded-2xl flex items-center justify-center">
                    <Sparkles size={20} className="text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-black text-xl tracking-tighter">Cupinxa AI</h3>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest leading-none mt-1">Conectado / TrueNAS OS</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-all">
                   <Plus size={24} className="rotate-45" />
                </button>
             </div>

             <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6">
                {messages.map((m, i) => (
                  <div key={i} className={cn("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[85%] p-5 rounded-3xl text-sm leading-relaxed",
                      m.role === 'user' ? "bg-blue-600 text-white rounded-tr-none shadow-xl shadow-blue-100 font-medium" : "bg-gray-100 text-gray-800 rounded-tl-none font-semibold"
                    )}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {isLoading && (
                   <div className="flex justify-start">
                     <div className="bg-gray-50 p-4 rounded-3xl animate-pulse flex gap-2">
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-100" />
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-200" />
                     </div>
                   </div>
                )}
             </div>

             <div className="p-8 border-t border-gray-50">
                <div className="relative">
                  <input 
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                    placeholder="Pergunte ao Cupinxa..."
                    className="w-full bg-[#F5F5F7] border border-transparent focus:border-blue-200 focus:bg-white focus:ring-4 focus:ring-blue-50 focus:outline-none px-6 py-4 rounded-3xl text-sm font-bold transition-all pr-16"
                  />
                  <button 
                    onClick={handleSend}
                    className="absolute right-2 top-2 p-3 bg-black text-white rounded-2xl hover:bg-blue-600 transition-all active:scale-90"
                  >
                    <Send size={18} />
                  </button>
                </div>
                <p className="text-center text-[10px] text-gray-400 mt-6 font-bold uppercase tracking-widest">Motorizado por Google Gemini & Double Tech</p>
             </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function PostSalesView() {
  const [sales, setSales] = useState<any[]>([]);
  const [selectedSale, setSelectedSale] = useState<any>(null);
  const [phase, setPhase] = useState(1);
  const [loading, setLoading] = useState(false);
  const [acertosHistory, setAcertosHistory] = useState<any[]>([]);
  const [viewHistory, setViewHistory] = useState(false);

  // Phase 1 Data
  const [valorVendaReal, setValorVendaReal] = useState(0);
  
  // Phase 2 Data
  const [investDudu, setInvestDudu] = useState(0);
  const [investMatheus, setInvestMatheus] = useState(0);

  // Phase 3 Data
  const [carroUsed, setCarroUsed] = useState(false);
  const [extraExpenses, setExtraExpenses] = useState<{desc: string, valor: number, owner: string}[]>([]);
  const [newExpense, setNewExpense] = useState({ desc: '', valor: 0, owner: 'Matheus' });

  // Phase 4 Data
  const [receivedDudu, setReceivedDudu] = useState(0);
  const [receivedMatheus, setReceivedMatheus] = useState(0);

  // Phase 5 Result
  const [report, setReport] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSales();
    fetchAcertos();
  }, []);

  const fetchSales = async () => {
    const res = await fetch('/api/sales/report');
    const data = await res.json();
    setSales(data);
  };

  const fetchAcertos = async () => {
    const res = await fetch('/api/pos-venda/acertos');
    const data = await res.json();
    setAcertosHistory(data);
  };

  const selectSale = (sale: any) => {
    setSelectedSale(sale);
    setValorVendaReal(sale.valor_total);
    setPhase(1);
    // Reset other states
    setInvestDudu(0);
    setInvestMatheus(0);
    setCarroUsed(false);
    setExtraExpenses([]);
    setReceivedDudu(0);
    setReceivedMatheus(0);
    setReport('');
  };

  const calculateResults = () => {
    const custoTotal = selectedSale.custo_total_centavos / 100;
    const lucroBruto = valorVendaReal - custoTotal;
    
    // Phase 3: Operational Costs
    const taxaCarro = carroUsed ? lucroBruto * 0.07 : 0;
    const lucroLiquido = lucroBruto - taxaCarro;
    const shareLucro = lucroLiquido / 2;
    
    // Firma Recebeu: Capital de Giro (Custo) + Fundo do Carro
    const valorFirma = custoTotal + taxaCarro;

    // Expenses Rateio
    const extraExpensesList = extraExpenses.map(e => {
      const half = e.valor / 2;
      return { 
        ...e, 
        half, 
        logic: `Dividindo R$ ${e.valor.toLocaleString('pt-BR')} por 2 = R$ ${half.toLocaleString('pt-BR')} para cada.` 
      };
    });

    // Final Calculation Memory
    // Dudu: Investimento + Meio Lucro + (Metade do que Matheus pagou - se Matheus pagou Dudu deve metade, mas se Dudu pagou ele recebe metade do Matheus)
    // Simplified: Invest + ShareLucro + (Expenses Paid by Him / 2) - (Expenses Paid by Matheus / 2)
    const totalExpByDudu = extraExpensesList.filter(e => e.owner === 'Eduardo').reduce((acc, e) => acc + e.valor, 0);
    const totalExpByMatheus = extraExpensesList.filter(e => e.owner === 'Matheus').reduce((acc, e) => acc + e.valor, 0);

    const adjustmentDudu = (totalExpByDudu / 2) - (totalExpByMatheus / 2);
    const idealDudu = investDudu + shareLucro + adjustmentDudu;

    const adjustmentMatheus = (totalExpByMatheus / 2) - (totalExpByDudu / 2);
    const idealMatheus = investMatheus + shareLucro + adjustmentMatheus;

    // Report Generation
    let text = `Custo: (PC #${selectedSale.id} - ${selectedSale.cliente || 'Consumidor'})\n\n`;
    
    selectedSale.itens?.forEach((i: any) => {
      text += `📦 ${i.descricao} - R$ ${(i.valor_unitario_centavos/100).toLocaleString('pt-BR')}\n`;
    });
    
    text += `\nCusto Total: R$ ${custoTotal.toLocaleString('pt-BR')}\n`;
    text += `VENDA: R$ ${valorVendaReal.toLocaleString('pt-BR')}\n`;
    text += `LUCRO: R$ ${lucroBruto.toLocaleString('pt-BR')} - 7% CARRO NA RUA = R$ ${taxaCarro.toLocaleString('pt-BR')}\n`;
    text += `LUCRO FINAL: R$ ${lucroLiquido.toLocaleString('pt-BR')} / 2 = R$ ${shareLucro.toLocaleString('pt-BR')} (Para cada sócio)\n\n`;

    text += `FIRMA PAGA DUDU: R$ ${investDudu.toLocaleString('pt-BR')}\n`;
    text += `FIRMA PAGA MATHEUS: R$ ${investMatheus.toLocaleString('pt-BR')}\n`;
    text += `FIRMA RECEBEU: R$ ${valorFirma.toLocaleString('pt-BR')} (VALOR PARA REINVESTIR)\n\n`;

    extraExpensesList.forEach(e => {
      text += `CALCULO ${e.desc.toUpperCase()}: ${e.logic} ( ${e.owner.toUpperCase()} PAGOU )\n`;
    });
    if (!extraExpensesList.length) text += `NENHUMA DESPESA EXTRA LANÇADA.\n`;
    
    text += `\nVALOR DUDU: R$ ${investDudu.toLocaleString('pt-BR')} (Invest) + R$ ${shareLucro.toLocaleString('pt-BR')} (Lucro) ${adjustmentDudu >= 0 ? '+' : '-'} R$ ${Math.abs(adjustmentDudu).toLocaleString('pt-BR')} (Ajuste) = TOTAL R$ ${idealDudu.toLocaleString('pt-BR')}\n`;
    text += `VALOR MATHEUS: R$ ${investMatheus.toLocaleString('pt-BR')} (Invest) + R$ ${shareLucro.toLocaleString('pt-BR')} (Lucro) ${adjustmentMatheus >= 0 ? '+' : '-'} R$ ${Math.abs(adjustmentMatheus).toLocaleString('pt-BR')} (Ajuste) = TOTAL R$ ${idealMatheus.toLocaleString('pt-BR')}\n\n`;

    text += `RETORNO:\n`;
    text += `MATHEUS ESTÁ COM: R$ ${receivedMatheus.toLocaleString('pt-BR')}\n`;
    text += `DUDU ESTÁ COM: R$ ${receivedDudu.toLocaleString('pt-BR')}\n\n`;

    const diffDudu = idealDudu - receivedDudu;
    if (Math.abs(diffDudu) < 0.1) {
      text += `✅ TUDO CERTO: Valores batem perfeitamente.`;
    } else if (diffDudu > 0) {
      text += `🚩 MATHEUS deve transferir R$ ${diffDudu.toLocaleString('pt-BR')} para o DUDU.`;
    } else {
      text += `🚩 DUDU deve transferir R$ ${Math.abs(diffDudu).toLocaleString('pt-BR')} para o MATHEUS.`;
    }

    setReport(text);
  };

  const handleSaveAcerto = async () => {
    setSaving(true);
    try {
      await fetch('/api/pos-venda/acertos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venda_id: selectedSale.id,
          relatorio: report,
          detalhes: {
             valorVendaReal,
             investDudu,
             investMatheus,
             carroUsed,
             extraExpenses,
             receivedDudu,
             receivedMatheus
          }
        })
      });
      alert("Acerto salvo com sucesso!");
      setSelectedSale(null);
      fetchAcertos();
    } catch (err) {
      alert("Erro ao salvar acerto.");
    } finally {
      setSaving(false);
    }
  };

  if (viewHistory) {
    return (
      <div className="p-10 space-y-10 max-w-5xl mx-auto">
        <div className="flex items-center justify-between">
           <button onClick={() => setViewHistory(false)} className="flex items-center gap-2 text-gray-500 hover:text-black font-bold">
              <ChevronLeft size={18}/> Voltar
           </button>
           <h2 className="text-3xl font-black tracking-tighter italic">Histórico de Acertos</h2>
        </div>
        <div className="space-y-6">
           {acertosHistory.map(a => (
             <div key={a.id} className="bg-white border rounded-[32px] p-8 space-y-4">
                <div className="flex justify-between items-start">
                   <div>
                      <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">FECHAMENTO #{a.id}</p>
                      <h3 className="text-lg font-black">{a.cliente_nome || 'Consumidor'} - {new Date(a.data_venda).toLocaleDateString()}</h3>
                   </div>
                   <span className="px-3 py-1 bg-gray-100 rounded-lg text-[10px] font-black">{new Date(a.data_acerto).toLocaleString()}</span>
                </div>
                <div className="bg-gray-50 p-6 rounded-2xl whitespace-pre-wrap font-mono text-[11px] leading-relaxed">
                   {a.relatorio}
                </div>
             </div>
           ))}
           {!acertosHistory.length && <p className="text-center py-20 text-gray-400 italic">Nenhum histórico encontrado.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="p-10 space-y-10 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-black text-blue-600 uppercase tracking-[0.2em] mb-2">Pós-venda & Divisão</p>
          <h2 className="text-4xl font-black tracking-tighter">Acerto de Contas.</h2>
        </div>
        <button 
          onClick={() => setViewHistory(true)}
          className="px-6 py-3 bg-white border border-gray-200 hover:bg-black hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all"
        >
          <History size={16}/> Histórico
        </button>
      </div>

      {!selectedSale ? (
        <div className="space-y-6">
           <div className="bg-white border p-10 rounded-[40px] shadow-sm">
              <h3 className="font-black text-xl tracking-tighter mb-6 flex items-center gap-3">
                 <ShoppingCart size={24} className="text-blue-600"/> Selecione a Venda para Acerto
              </h3>
              <div className="grid gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                 {sales.map(s => (
                   <button 
                    key={s.id} 
                    onClick={() => selectSale(s)}
                    className="w-full bg-gray-50 hover:bg-white hover:border-black border border-transparent p-6 rounded-[24px] text-left transition-all flex items-center gap-6 group"
                   >
                     <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center font-black text-xs text-gray-400 group-hover:bg-black group-hover:text-white transition-colors">
                        #{s.id}
                     </div>
                     <div className="flex-1">
                        <p className="font-black text-gray-900">{s.cliente || 'Consumidor Final'}</p>
                        <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none mt-1">
                          {new Date(s.data_venda).toLocaleDateString()} • {s.vendedor}
                        </p>
                     </div>
                     <div className="text-right">
                        <p className="text-lg font-black italic">R$ {s.valor_total.toLocaleString('pt-BR')}</p>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Valor Venda</p>
                     </div>
                     <ChevronRight size={18} className="text-gray-300 group-hover:text-black transition-all" />
                   </button>
                 ))}
                 {!sales.length && <p className="p-10 text-center text-gray-400 italic">Nenhum venda encontrada no banco.</p>}
              </div>
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
           {/* Phase Steps Left Sidebar */}
           <div className="lg:col-span-1 space-y-4">
              {[1, 2, 3, 4, 5].map(p => (
                <div 
                  key={p}
                  className={cn(
                    "p-6 rounded-[24px] border transition-all flex items-center gap-4",
                    phase === p ? "bg-black text-white shadow-xl shadow-black/20" : 
                    phase > p ? "bg-green-50 text-green-700 border-green-100" : "bg-white text-gray-400 border-gray-100"
                  )}
                >
                   <div className={cn(
                     "w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black",
                     phase === p ? "bg-white text-black" : 
                     phase > p ? "bg-green-200 text-green-800" : "bg-gray-100 text-gray-400"
                   )}>
                      {p}
                   </div>
                   <p className="text-[10px] font-black uppercase tracking-widest">
                     {p === 1 ? 'Levantamento Base' : p === 2 ? 'Investimentos' : p === 3 ? 'Custos & Rateio' : p === 4 ? 'Recebimentos' : 'Veredito Final'}
                   </p>
                </div>
              ))}
              
              <button 
                onClick={() => setSelectedSale(null)}
                className="w-full py-4 mt-6 text-xs font-black uppercase tracking-widest text-red-400 hover:text-red-600 flex items-center justify-center gap-2 transition-all"
              >
                <X size={16}/> Cancelar Fechamento
              </button>
           </div>

           {/* Active Phase Content */}
           <div className="lg:col-span-2 space-y-6">
              <AnimatePresence mode="wait">
                 {phase === 1 && (
                   <motion.div initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} className="bg-white border p-10 rounded-[40px] shadow-sm space-y-8">
                      <h3 className="text-2xl font-black italic tracking-tighter">Fase 1: Levantamento Base 📊</h3>
                      <div className="grid grid-cols-2 gap-6">
                         <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                            <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-2">Custo das Peças (Automático)</label>
                            <p className="text-2xl font-black italic">R$ {(selectedSale.custo_total_centavos / 100).toLocaleString('pt-BR')}</p>
                         </div>
                         <div className="bg-blue-50/30 p-6 rounded-3xl border border-blue-100">
                            <label className="text-[10px] font-black uppercase text-blue-600 tracking-widest block mb-1">Valor Final de Venda</label>
                            <input 
                              type="number" 
                              value={valorVendaReal} 
                              onChange={(e) => setValorVendaReal(parseFloat(e.target.value))}
                              className="w-full bg-transparent border-none p-0 text-2xl font-black italic focus:ring-0" 
                            />
                            <p className="text-[10px] font-bold text-blue-400">Pode ser ajustado se houve negociação</p>
                         </div>
                      </div>
                      <div className="bg-gray-50 p-6 rounded-3xl">
                         <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-3">Lista de Hardware Vinculado</h4>
                         <div className="space-y-2">
                            {selectedSale.itens?.map((i: any, idx: number) => (
                              <div key={idx} className="flex justify-between text-xs font-bold text-gray-600">
                                 <span>{i.quantidade}x {i.descricao}</span>
                                 <span>R$ {(i.valor_unitario_centavos/100).toLocaleString('pt-BR')}</span>
                              </div>
                            ))}
                         </div>
                      </div>
                      <button onClick={() => setPhase(2)} className="w-full py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/20 hover:scale-[1.02] transition-all">Próxima Fase: Origem do Capital</button>
                   </motion.div>
                 )}

                 {phase === 2 && (
                   <motion.div initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} className="bg-white border p-10 rounded-[40px] shadow-sm space-y-8">
                      <h3 className="text-2xl font-black italic tracking-tighter">Fase 2: Origem do Investimento 🏦</h3>
                      <p className="text-sm text-gray-500 font-medium">Informe quanto cada sócio tirou do bolso para pagar os custos deste PC.</p>
                      
                      <div className="space-y-6">
                        <div className="bg-gray-50 p-8 rounded-3xl flex items-center justify-between group focus-within:ring-2 focus-within:ring-black transition-all">
                           <div>
                              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Investimento Dudu (Eduardo)</p>
                              <input 
                                type="number" 
                                value={investDudu} 
                                onChange={(e) => setInvestDudu(parseFloat(e.target.value) || 0)}
                                className="bg-transparent border-none p-0 text-3xl font-black focus:ring-0 w-full" 
                              />
                           </div>
                           <Users2 size={32} className="text-gray-200 group-focus-within:text-black transition-all" />
                        </div>

                        <div className="bg-gray-50 p-8 rounded-3xl flex items-center justify-between group focus-within:ring-2 focus-within:ring-black transition-all">
                           <div>
                              <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Investimento Matheus</p>
                              <input 
                                type="number" 
                                value={investMatheus} 
                                onChange={(e) => setInvestMatheus(parseFloat(e.target.value) || 0)}
                                className="bg-transparent border-none p-0 text-3xl font-black focus:ring-0 w-full" 
                              />
                           </div>
                           <Users2 size={32} className="text-gray-200 group-focus-within:text-black transition-all" />
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <button onClick={() => setPhase(1)} className="px-10 py-5 bg-gray-100 text-black rounded-2xl font-black uppercase tracking-widest text-xs">Voltar</button>
                        <button onClick={() => setPhase(3)} className="flex-1 py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/20 hover:scale-[1.02] transition-all">Próxima Fase: Operacional</button>
                      </div>
                   </motion.div>
                 )}

                 {phase === 3 && (
                   <motion.div initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} className="bg-white border p-10 rounded-[40px] shadow-sm space-y-8">
                      <h3 className="text-2xl font-black italic tracking-tighter">Fase 3: Custos Operacionais ⛽</h3>
                      
                      <div 
                        onClick={() => setCarroUsed(!carroUsed)}
                        className={cn(
                          "p-8 rounded-[32px] border-2 cursor-pointer transition-all flex items-center justify-between",
                          carroUsed ? "bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-500/20 scale-[1.02]" : "bg-white border-gray-100 text-gray-400 grayscale hover:grayscale-0"
                        )}
                      >
                         <div className="flex items-center gap-6">
                            <Car size={32} />
                            <div>
                               <p className="font-black italic text-lg leading-tight">Vantagem Operacional: Carro na Rua</p>
                               <p className={cn("text-[10px] font-bold uppercase", carroUsed ? "text-blue-200" : "text-gray-400")}>Retenção de 7% do lucro bruto para a firma</p>
                            </div>
                         </div>
                         <div className={cn("w-6 h-6 rounded-full border-2 flex items-center justify-center", carroUsed ? "bg-white border-white text-blue-600" : "border-gray-200")}>
                            {carroUsed && <Check size={14} />}
                         </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Despesas Variáveis</h4>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                           <input 
                            placeholder="Descrição (Ex: Lanche, Gasosa)" 
                            className="md:col-span-5 bg-gray-50 border-none rounded-2xl p-4 text-sm font-bold"
                            value={newExpense.desc}
                            onChange={e => setNewExpense({...newExpense, desc: e.target.value})}
                           />
                           <input 
                            type="number" 
                            placeholder="Valor" 
                            className="md:col-span-3 bg-gray-50 border-none rounded-2xl p-4 text-sm font-bold"
                            value={newExpense.valor}
                            onChange={e => setNewExpense({...newExpense, valor: parseFloat(e.target.value) || 0})}
                           />
                           <select 
                            className="md:col-span-3 bg-gray-50 border-none rounded-2xl p-4 text-[10px] font-black uppercase"
                            value={newExpense.owner}
                            onChange={e => setNewExpense({...newExpense, owner: e.target.value})}
                           >
                              <option>Matheus</option>
                              <option>Eduardo</option>
                           </select>
                           <button 
                            onClick={() => {
                              if (!newExpense.desc || !newExpense.valor) return;
                              setExtraExpenses([...extraExpenses, newExpense]);
                              setNewExpense({ desc: '', valor: 0, owner: 'Matheus' });
                            }}
                            className="md:col-span-1 bg-black text-white rounded-2xl flex items-center justify-center"
                           >
                              <Plus size={18}/>
                           </button>
                        </div>

                        <div className="space-y-2 mt-4">
                           {extraExpenses.map((e, idx) => (
                             <div key={idx} className="bg-gray-50 p-4 rounded-xl flex justify-between items-center animate-in fade-in zoom-in-95">
                                <span className="text-xs font-bold text-gray-700">{e.desc} - (<b>{e.owner}</b>)</span>
                                <div className="flex items-center gap-4">
                                   <span className="font-black text-xs">R$ {e.valor.toLocaleString('pt-BR')}</span>
                                   <button onClick={() => setExtraExpenses(extraExpenses.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600 transition-all"><X size={14}/></button>
                                </div>
                             </div>
                           ))}
                        </div>
                      </div>

                      <div className="flex gap-4 pt-6">
                        <button onClick={() => setPhase(2)} className="px-10 py-5 bg-gray-100 text-black rounded-2xl font-black uppercase tracking-widest text-xs">Voltar</button>
                        <button onClick={() => setPhase(4)} className="flex-1 py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/20 hover:scale-[1.02] transition-all">Próxima Fase: Recebimentos</button>
                      </div>
                   </motion.div>
                 )}

                 {phase === 4 && (
                   <motion.div initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-20}} className="bg-white border p-10 rounded-[40px] shadow-sm space-y-8">
                      <h3 className="text-2xl font-black italic tracking-tighter">Fase 4: Destino do Recebimento 🏦</h3>
                      <p className="text-sm text-gray-500 font-medium">Informe quanto do dinheiro pago pelo cliente caiu na conta/mão de cada um.</p>
                      
                      <div className="grid grid-cols-2 gap-6">
                        <div className="bg-gray-50 p-8 rounded-[32px] border border-gray-100 focus-within:ring-2 focus-within:ring-blue-600 transition-all">
                           <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">Caiu na conta do Eduardo</label>
                           <input 
                            type="number" 
                            value={receivedDudu} 
                            onChange={(e) => setReceivedDudu(parseFloat(e.target.value) || 0)}
                            className="bg-transparent border-none p-0 text-3xl font-black focus:ring-0 w-full" 
                           />
                        </div>
                        <div className="bg-gray-50 p-8 rounded-[32px] border border-gray-100 focus-within:ring-2 focus-within:ring-blue-600 transition-all">
                           <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest block mb-1">Caiu na conta do Matheus</label>
                           <input 
                            type="number" 
                            value={receivedMatheus} 
                            onChange={(e) => setReceivedMatheus(parseFloat(e.target.value) || 0)}
                            className="bg-transparent border-none p-0 text-3xl font-black focus:ring-0 w-full" 
                           />
                        </div>
                      </div>

                      <div className={cn(
                        "p-6 rounded-3xl flex items-center justify-between font-black uppercase text-xs tracking-widest",
                        Math.abs((receivedDudu + receivedMatheus) - valorVendaReal) < 0.1 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700 animate-pulse"
                      )}>
                         <span>Soma Recebida: R$ {(receivedDudu + receivedMatheus).toLocaleString('pt-BR')}</span>
                         <span>Valor de Venda: R$ {valorVendaReal.toLocaleString('pt-BR')}</span>
                      </div>

                      <div className="flex gap-4">
                        <button onClick={() => setPhase(3)} className="px-10 py-5 bg-gray-100 text-black rounded-2xl font-black uppercase tracking-widest text-xs">Voltar</button>
                        <button 
                          disabled={Math.abs((receivedDudu + receivedMatheus) - valorVendaReal) > 0.1}
                          onClick={() => {
                            calculateResults();
                            setPhase(5);
                          }} 
                          className="flex-1 py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/20 hover:scale-[1.02] transition-all disabled:opacity-30 disabled:hover:scale-100"
                        >
                          Concluir Fechamento
                        </button>
                      </div>
                   </motion.div>
                 )}

                 {phase === 5 && (
                   <motion.div initial={{opacity:0, scale:0.95}} animate={{opacity:1, scale:1}} exit={{opacity:0, scale:0.95}} className="bg-white border p-10 rounded-[40px] shadow-sm space-y-8">
                      <div className="flex items-center justify-between">
                         <h3 className="text-2xl font-black italic tracking-tighter">Veredito Final 🏆</h3>
                         <div className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-green-200">
                            <Check size={24} />
                         </div>
                      </div>
                      
                      <div className="bg-gray-900 text-green-400 p-8 rounded-[32px] font-mono text-xs leading-relaxed max-h-[400px] overflow-y-auto scrollbar-hide selection:bg-green-500 selection:text-black">
                         {report}
                      </div>

                      <div className="flex gap-4">
                        <button 
                          onClick={() => {
                            const blob = new Blob([report], { type: 'text/plain' });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `Acerto_${selectedSale.id}_${new Date().toISOString()}.txt`;
                            link.click();
                          }}
                          className="px-10 py-5 bg-gray-100 text-black rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2"
                        >
                           <FileText size={16}/> Baixar Relatório
                        </button>
                        <button 
                          onClick={handleSaveAcerto}
                          disabled={saving}
                          className="flex-1 py-5 bg-black text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                        >
                           <ClipboardCheck size={18}/> Finalizar e Arquivar
                        </button>
                      </div>
                   </motion.div>
                 )}
              </AnimatePresence>
           </div>
        </div>
      )}
    </div>
  );
}
