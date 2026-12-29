
import { useEffect, useState } from "react";
import Auth from "./Auth.jsx";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  MoreHorizontal,
  Download,
  CalendarDays,
  Menu,
  X,
  TrendingUp,
  CircleDollarSign,
  PiggyBank,
  Landmark,
  ChevronDown,
  Send,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Accounts", icon: Wallet },
  { name: "Transactions", icon: ArrowLeftRight },
  { name: "Cards", icon: CreditCard },
  { name: "Analytics", icon: ChartNoAxesCombined },
];

const cashFlow = [
  { month: "Jul", income: 45, expense: 25 },
  { month: "Aug", income: 58, expense: 32 },
  { month: "Sep", income: 52, expense: 28 },
  { month: "Oct", income: 72, expense: 40 },
  { month: "Nov", income: 65, expense: 35 },
  { month: "Dec", income: 85, expense: 45 },
];

const spending = [
  { category: "Shopping", amount: 12500, percent: 75, color: "bg-blue-500" },
  { category: "Food & Dining", amount: 8200, percent: 55, color: "bg-purple-500" },
  { category: "Transport", amount: 5400, percent: 40, color: "bg-cyan-500" },
  { category: "Entertainment", amount: 3200, percent: 25, color: "bg-orange-500" },
];

const transactionColors = {
  Shopping: "bg-orange-500/20 text-orange-400",
  Income: "bg-emerald-500/20 text-emerald-400",
  Food: "bg-orange-500/20 text-orange-400",
  Entertainment: "bg-red-500/20 text-red-400",
  Transport: "bg-cyan-500/20 text-cyan-400",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [token, setToken] = useState(() => sessionStorage.getItem("fincore_token"));
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(
    () => Boolean(sessionStorage.getItem("fincore_token"))
  );

  function handleLogin(profile, accessToken) {
    setUser(profile);
    setToken(accessToken);
  }

  function handleLogout() {
    sessionStorage.removeItem("fincore_token");
    setToken(null);
    setUser(null);
    setStats(null);
    setTransactions([]);
    setAccounts([]);
    setCards([]);
    setActivePage("Overview");
  }
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [search, setSearch] = useState("");

  // Backend data
  const [stats, setStats] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [cards, setCards] = useState([]);

  // Loading and error state
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // Fetch all data from FastAPI
  async function fetchDashboardData() {
    try {
      setLoading(true);
      setApiError("");

      const authHeaders = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const [
        statsResponse,
        transactionsResponse,
        accountsResponse,
        cardsResponse,
      ] = await Promise.all([
        fetch("/api/dashboard/stats", { headers: authHeaders }),
        fetch("/api/transactions", { headers: authHeaders }),
        fetch("/api/accounts", { headers: authHeaders }),
        fetch("/api/cards", { headers: authHeaders }),
      ]);

      if (
        !statsResponse.ok ||
        !transactionsResponse.ok ||
        !accountsResponse.ok ||
        !cardsResponse.ok
      ) {
        throw new Error("Unable to fetch data from backend.");
      }

      const statsData = await statsResponse.json();
      const transactionsData = await transactionsResponse.json();
      const accountsData = await accountsResponse.json();
      const cardsData = await cardsResponse.json();

      setStats(statsData);
      setTransactions(transactionsData);
      setAccounts(accountsData);
      setCards(cardsData);
    } catch (error) {
      setApiError(error.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function restoreSession() {
      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const response = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Session expired");

        setUser(await response.json());
      } catch {
        sessionStorage.removeItem("fincore_token");
        setToken(null);
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    }

    restoreSession();
  }, []);

  useEffect(() => {
    if (token && user) fetchDashboardData();
  }, [token, user]);

  // Search transactions
  const filteredTransactions = transactions.filter((item) =>
    `${item.name} ${item.category} ${item.type} ${item.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Account calculations
  const activeAccounts = accounts.filter(
    (account) => account.status === "Active"
  );

  const activeAccountBalance = activeAccounts.reduce(
    (total, account) => total + Number(account.balance),
    0
  );

  // Transaction calculations
  const totalCredits = transactions
    .filter((item) => item.type === "credit")
    .reduce((total, item) => total + Number(item.amount), 0);

  const totalDebits = transactions
    .filter((item) => item.type === "debit")
    .reduce((total, item) => total + Number(item.amount), 0);

  // Statistics card
  const StatCard = ({ title, amount, change, icon: Icon, positive }) => (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:border-blue-500/50">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
          <Icon size={20} />
        </div>
      </div>

      <h2 className="mt-5 text-2xl font-bold tracking-tight">
        {loading ? "Loading..." : amount}
      </h2>

      <p className={`mt-2 text-xs ${
        positive ? "text-emerald-400" : "text-slate-400"
      }`}>
        {change}
      </p>
    </div>
  );

  // Sidebar
  const SidebarContent = () => (
    <>
      <div className="flex items-center gap-3 px-6 py-7">
        <div className="rounded-xl bg-blue-600 p-2.5">
          <Landmark size={23} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-wide">FinCore</h1>
          <p className="text-xs text-slate-500">FINANCIAL PLATFORM</p>
        </div>
      </div>

      <div className="px-4">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Main Menu
        </p>

        {navigation.map(({ name, icon: Icon }) => (
          <button
            key={name}
            onClick={() => {
              setActivePage(name);
              setSidebarOpen(false);
              setSearch("");
            }}
            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
              activePage === name
                ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icon size={19} />
            {name}
          </button>
        ))}
      </div>

      <div className="mt-8 px-4">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Preferences
        </p>

        <button
          onClick={() => {
            setActivePage("Settings");
            setSidebarOpen(false);
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm ${
            activePage === "Settings"
              ? "bg-blue-600 text-white"
              : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Settings size={19} />
          Settings
        </button>
      </div>

      <div className="mt-auto p-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
          <div className="mb-2 flex items-center gap-2 text-blue-400">
            <CircleDollarSign size={20} />
            <span className="text-sm font-semibold">FinCore Demo</span>
          </div>

          <p className="text-xs leading-5 text-slate-400">
            Financial dashboard using sample data for demonstration.
          </p>
        </div>
      </div>
    </>
  );

  // Reusable API error message
  const ErrorMessage = () => (
    apiError ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
        <span>Backend error: {apiError}</span>
        <button
          onClick={fetchDashboardData}
          className="font-semibold underline"
        >
          Retry
        </button>
      </div>
    ) : null
  );

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        Checking your session...
      </div>
    );
  }

  if (!user) return <Auth onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-[#080d18] text-slate-100">
      <div className="flex min-h-screen">

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-[#0d1525] transition-transform lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute right-4 top-5 text-slate-400 lg:hidden"
          >
            <X size={22} />
          </button>

          <SidebarContent />
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">

          {/* Header */}
          <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080d18]/95 px-4 backdrop-blur md:px-8">

            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-slate-300 lg:hidden"
              >
                <Menu size={23} />
              </button>

              <div>
                <h2 className="text-lg font-semibold">{activePage}</h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Welcome back! Here's your financial overview.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={fetchDashboardData}
                title="Refresh dashboard"
                className="rounded-xl border border-slate-800 p-2.5 text-slate-400 hover:bg-slate-800"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <button className="relative rounded-xl border border-slate-800 p-2.5 text-slate-400 hover:bg-slate-800">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500" />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 font-semibold">
                  H
                </div>

                <div className="hidden sm:block">
                  <p className="text-sm font-medium">{user.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {user.role === "admin" ? "Administrator" : user.email}
                  </p>
                </div>

                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Logout
                </button>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          {/* ===================================== */}
          {/* ACCOUNTS PAGE */}
          {/* ===================================== */}

          {activePage === "Accounts" && (
            <div className="space-y-7 p-4 md:p-8">

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  My Accounts
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Account information retrieved from PostgreSQL.
                </p>
              </div>

              <ErrorMessage />

              {/* Account summary */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">Total Accounts</p>
                  <h2 className="mt-3 text-3xl font-bold">
                        {loading ? "..." : accounts.length}
                  </h2>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">
                    Total Active Account Balance
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-emerald-400">
                    {loading
                      ? "Loading..."
                      : formatCurrency(activeAccountBalance)}
                  </h2>
                </div>

              </div>

              {/* Accounts table */}
              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

                <div className="border-b border-slate-800 p-5">
                  <h3 className="font-semibold">All Bank Accounts</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Live records from FinCore database
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">

                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Account Name</th>
                        <th className="px-5 py-4">Account Type</th>
                        <th className="px-5 py-4">Account Number</th>
                        <th className="px-5 py-4 text-right">Balance</th>
                        <th className="px-5 py-4 text-right">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">

                      {loading ? (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-400">
                            Loading accounts...
                          </td>
                        </tr>
                      ) : accounts.map((account) => (
                        <tr key={account.id} className="hover:bg-slate-800/40">

                          <td className="px-5 py-4 font-medium">
                            {account.account_name}
                          </td>

                          <td className="px-5 py-4 text-slate-400">
                            {account.account_type}
                          </td>

                          <td className="px-5 py-4 text-slate-400">
                            {account.account_number}
                          </td>

                          <td className="px-5 py-4 text-right font-semibold">
                            {formatCurrency(account.balance)}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <span className={`rounded-full px-3 py-1 text-xs ${
                              account.status === "Active"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-red-500/10 text-red-400"
                            }`}>
                              {account.status}
                            </span>
                          </td>

                        </tr>
                      ))}

                      {!loading && accounts.length === 0 && (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-400">
                            No accounts found.
                          </td>
                        </tr>
                      )}

                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="pb-4 text-xs text-slate-600">
                FinCore Accounts — Demo financial data.
              </footer>

            </div>
          )}

          {/* ===================================== */}
          {/* TRANSACTIONS PAGE */}
          {/* ===================================== */}

          {activePage === "Transactions" && (
            <div className="space-y-7 p-4 md:p-8">

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  Transactions
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Monitor all your financial transactions.
                </p>
              </div>

              <ErrorMessage />

              {/* Transaction summary */}
              <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">
                    Total Transactions
                  </p>
                  <h2 className="mt-3 text-2xl font-bold">
                    {loading ? "..." : transactions.length}
                  </h2>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">Total Credits</p>
                  <h2 className="mt-3 text-2xl font-bold text-emerald-400">
                    {loading ? "Loading..." : formatCurrency(totalCredits)}
                  </h2>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">Total Debits</p>
                  <h2 className="mt-3 text-2xl font-bold text-red-400">
                    {loading ? "Loading..." : formatCurrency(totalDebits)}
                  </h2>
                </div>

              </div>

              {/* Transactions table */}
              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">

                  <div>
                    <h3 className="font-semibold">All Transactions</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Records retrieved from PostgreSQL
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2">
                    <Search size={16} className="text-slate-500" />

                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search transactions..."
                      className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-500 sm:w-48"
                    />
                  </div>

                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">

                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Transaction</th>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Date</th>
                        <th className="px-5 py-4">Type</th>
                        <th className="px-5 py-4 text-right">Amount</th>
                        <th className="px-5 py-4 text-right">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">

                      {loading ? (
                        <tr>
                          <td colSpan="6" className="p-8 text-center text-slate-400">
                            Loading transactions...
                          </td>
                        </tr>
                      ) : filteredTransactions.map((item) => {

                        const isCredit = item.type === "credit";

                        return (
                          <tr key={item.id} className="hover:bg-slate-800/40">

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">

                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-semibold ${
                                  transactionColors[item.category] ||
                                  "bg-blue-500/20 text-blue-400"
                                }`}>
                                  {item.name
                                    .split(" ")
                                    .map((word) => word[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>

                                <span className="font-medium">
                                  {item.name}
                                </span>

                              </div>
                            </td>

                            <td className="px-5 py-4 text-slate-400">
                              {item.category}
                            </td>

                            <td className="px-5 py-4 text-slate-400">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString("en-IN")
                                : "-"}
                            </td>

                            <td className="px-5 py-4">
                              <span className={`rounded-full px-3 py-1 text-xs ${
                                isCredit
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-red-500/10 text-red-400"
                              }`}>
                                {isCredit ? "Credit" : "Debit"}
                              </span>
                            </td>

                            <td className={`px-5 py-4 text-right font-semibold ${
                              isCredit ? "text-emerald-400" : "text-red-400"
                            }`}>
                              {isCredit ? "+" : "-"}
                              {formatCurrency(item.amount)}
                            </td>

                            <td className="px-5 py-4 text-right">
                              <span className={`rounded-full px-3 py-1 text-xs ${
                                item.status === "Completed"
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-orange-500/10 text-orange-400"
                              }`}>
                                {item.status}
                              </span>
                            </td>

                          </tr>
                        );
                      })}

                      {!loading && filteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan="6" className="p-8 text-center text-slate-400">
                            No transactions found.
                          </td>
                        </tr>
                      )}

                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="pb-4 text-xs text-slate-600">
                FinCore Transactions — Demo financial data.
              </footer>

            </div>
          )}

          {/* ===================================== */}
          {/* OVERVIEW PAGE */}
          {/* ===================================== */}

          {activePage === "Overview" && (
            <div className="space-y-7 p-4 md:p-8">

              {/* Heading */}
              <div className="flex flex-wrap items-center justify-between gap-4">

                <div>
                  <h1 className="text-2xl font-bold md:text-3xl">
                    Financial Overview
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Track your demo accounts and transactions in one place.
                  </p>
                </div>

                <div className="flex gap-2">

                  <button className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800">
                    <CalendarDays size={17} />
                    Last 30 days
                  </button>

                  <button
                    onClick={() => setActivePage("Transactions")}
                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"
                  >
                    <Plus size={17} />
                    <span className="hidden sm:inline">View Transactions</span>
                    <span className="sm:hidden">Transactions</span>
                  </button>

                </div>
              </div>

              <ErrorMessage />

              {/* Balance card */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-6 shadow-xl shadow-blue-950/30 md:p-8">

                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
                <div className="absolute -bottom-28 right-28 h-64 w-64 rounded-full border-[35px] border-white/5" />

                <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">

                  <div>

                    <div className="flex items-center gap-2 text-blue-100">
                      <Wallet size={18} />
                      <p className="text-sm">Total Demo Balance</p>

                      <button onClick={() => setShowBalance(!showBalance)}>
                        {showBalance
                          ? <Eye size={17} />
                          : <EyeOff size={17} />}
                      </button>
                    </div>

                    <h2 className="mt-4 text-3xl font-bold md:text-4xl">
                      {loading
                        ? "Loading..."
                        : showBalance
                          ? formatCurrency(stats?.total_balance)
                          : "••••••••"}
                    </h2>

                    <p className="mt-3 text-sm text-blue-100">
                      <TrendingUp className="mr-1 inline" size={15} />
                      Demo account overview
                    </p>

                  </div>

                  <div className="rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur">
                    <p className="text-xs text-blue-100">Account Type</p>
                    <p className="mt-1 font-semibold">Premium Demo</p>
                    <p className="mt-2 text-xs text-blue-100">
                      **** **** 4582
                    </p>
                  </div>

                </div>

                <div className="relative z-10 mt-8 flex flex-wrap gap-3">

                  <button
                    onClick={() => setActivePage("Transactions")}
                    className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <Send size={16} />
                    Transactions
                  </button>

                  <button
                    onClick={() => setActivePage("Accounts")}
                    className="flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20"
                  >
                    <Download size={16} />
                    Accounts
                  </button>

                </div>
              </div>

              {/* Statistics */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                  title="Total Income"
                  amount={formatCurrency(stats?.total_income)}
                  change="Backend API data"
                  icon={ArrowDownLeft}
                  positive
                />

                <StatCard
                  title="Total Expenses"
                  amount={formatCurrency(stats?.total_expenses)}
                  change="Backend API data"
                  icon={ArrowUpRight}
                />

                <StatCard
                  title="Savings"
                  amount={formatCurrency(stats?.savings)}
                  change="Backend API data"
                  icon={PiggyBank}
                  positive
                />

                <StatCard
                  title="Active Accounts"
                  amount={stats?.active_accounts ?? 0}
                  change="Demo account information"
                  icon={CreditCard}
                  positive
                />

              </div>

              {/* Charts */}
              <div className="grid gap-6 xl:grid-cols-3">

                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 xl:col-span-2">

                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Cash Flow Analytics</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Monthly income vs expenses (sample data, ₹ thousands)
                      </p>
                    </div>

                    <MoreHorizontal className="text-slate-400" />
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={cashFlow}>

                        <defs>
                          <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>

                          <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" />

                        <XAxis
                          dataKey="month"
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                        />

                        <YAxis
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                        />

                        <Tooltip
                          contentStyle={{
                            background: "#0f172a",
                            border: "1px solid #334155",
                            borderRadius: "12px",
                            color: "#fff",
                          }}
                        />

                        <Area
                          type="monotone"
                          dataKey="income"
                          stroke="#3b82f6"
                          strokeWidth={3}
                          fill="url(#incomeGradient)"
                        />

                        <Area
                          type="monotone"
                          dataKey="expense"
                          stroke="#a78bfa"
                          strokeWidth={3}
                          fill="url(#expenseGradient)"
                        />

                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 flex gap-6 text-xs text-slate-400">
                    <span>
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-500" />
                      Income
                    </span>

                    <span>
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-purple-400" />
                      Expenses
                    </span>
                  </div>

                </section>

                {/* Spending breakdown */}
                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <div className="mb-6">
                    <h3 className="font-semibold">Spending Breakdown</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Sample monthly categories
                    </p>
                  </div>

                  <div className="space-y-6">
                    {spending.map((item) => (
                      <div key={item.category}>

                        <div className="mb-2 flex justify-between text-sm">
                          <span className="text-slate-300">
                            {item.category}
                          </span>

                          <span className="font-medium">
                            {formatCurrency(item.amount)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>

                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setActivePage("Analytics")}
                    className="mt-8 w-full rounded-xl border border-slate-700 py-3 text-sm text-slate-300 hover:bg-slate-800"
                  >
                    View Analytics
                  </button>

                </section>
              </div>

              {/* Recent transactions */}
              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">

                  <div>
                    <h3 className="font-semibold">Recent Transactions</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Transaction records from backend API
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2">
                    <Search size={16} className="text-slate-500" />

                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search transactions..."
                      className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-500 sm:w-48"
                    />
                  </div>

                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">

                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Transaction</th>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Type</th>
                        <th className="px-5 py-4 text-right">Amount</th>
                        <th className="px-5 py-4 text-right">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800">

                      {loading ? (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-400">
                            Loading transactions...
                          </td>
                        </tr>
                      ) : filteredTransactions.slice(0, 5).map((item) => {

                        const isCredit = item.type === "credit";

                        return (
                          <tr key={item.id} className="hover:bg-slate-800/40">

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">

                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-semibold ${
                                  transactionColors[item.category] ||
                                  "bg-blue-500/20 text-blue-400"
                                }`}>
                                  {item.name
                                    .split(" ")
                                    .map((word) => word[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>

                                <span className="font-medium">
                                  {item.name}
                                </span>

                              </div>
                            </td>

                            <td className="px-5 py-4 text-slate-400">
                              {item.category}
                            </td>

                            <td className="px-5 py-4 capitalize text-slate-400">
                              {item.type}
                            </td>

                            <td className={`px-5 py-4 text-right font-semibold ${
                              isCredit ? "text-emerald-400" : "text-red-400"
                            }`}>
                              {isCredit ? "+" : "-"}
                              {formatCurrency(item.amount)}
                            </td>

                            <td className="px-5 py-4 text-right">
                              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                                {item.status}
                              </span>
                            </td>

                          </tr>
                        );
                      })}

                      {!loading && filteredTransactions.length === 0 && (
                        <tr>
                          <td colSpan="5" className="p-8 text-center text-slate-400">
                            No matching transactions found.
                          </td>
                        </tr>
                      )}

                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-800 p-4 text-center">
                  <button
                    onClick={() => {
                      setSearch("");
                      setActivePage("Transactions");
                    }}
                    className="text-sm font-medium text-blue-400 hover:text-blue-300"
                  >
                    View all transactions →
                  </button>
                </div>

              </section>

              <footer className="flex flex-wrap justify-between gap-2 pb-4 text-xs text-slate-600">
                <p>© 2026 FinCore. Portfolio demonstration project.</p>
                <p>All financial information shown is sample data.</p>
              </footer>

            </div>
          )}

          {/* ===================================== */}
          {/* CARDS PAGE */}
          {/* ===================================== */}

          {activePage === "Cards" && (
            <div className="space-y-7 p-4 md:p-8">

              <div>
                <h1 className="text-2xl font-bold md:text-3xl">
                  My Cards
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Demo card information retrieved from PostgreSQL.
                </p>
              </div>

              <ErrorMessage />

              <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">Total Cards</p>
                  <h2 className="mt-3 text-3xl font-bold">
                    {loading ? "..." : cards.length}
                  </h2>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">Active Cards</p>
                  <h2 className="mt-3 text-3xl font-bold text-emerald-400">
                    {loading
                      ? "..."
                      : cards.filter(card => card.status === "Active").length}
                  </h2>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <p className="text-sm text-slate-400">
                    Total Available Demo Balance
                  </p>
                  <h2 className="mt-3 text-2xl font-bold text-blue-400">
                    {loading
                      ? "Loading..."
                      : formatCurrency(
                          cards.reduce(
                            (total, card) =>
                              total + Number(card.available_balance),
                            0
                          )
                        )}
                  </h2>
                </div>

              </div>

              <section>
                <div className="mb-5">
                  <h2 className="text-lg font-semibold">
                    Your Cards
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Fictional masked card records from the FinCore database.
                  </p>
                </div>

                {loading ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
                    Loading cards...
                  </div>
                ) : cards.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
                    No cards found.
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                    {cards.map((card) => (
                      <div
                        key={card.id}
                        className="overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 p-6 shadow-xl"
                      >

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CreditCard size={22} className="text-blue-400" />
                            <span className="text-sm font-semibold">
                              FinCore {card.card_type} Card
                            </span>
                          </div>

                          <span className={`rounded-full px-3 py-1 text-xs ${
                            card.status === "Active"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-red-500/15 text-red-400"
                          }`}>
                            {card.status}
                          </span>
                        </div>

                        <div className="mt-8">
                          <p className="text-xs text-slate-400">
                            CARD NUMBER
                          </p>
                          <p className="mt-2 text-lg font-semibold tracking-widest">
                            {card.card_number}
                          </p>
                        </div>

                        <div className="mt-7 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-400">
                              CARDHOLDER
                            </p>
                            <p className="mt-1 text-sm font-medium">
                              {card.cardholder_name}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              EXPIRES
                            </p>
                            <p className="mt-1 text-sm font-medium">
                              {String(card.expiry_month).padStart(2, "0")}/{card.expiry_year}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-slate-400">
                              NETWORK
                            </p>
                            <p className="mt-1 text-sm font-bold">
                              {card.card_network}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 border-t border-slate-700 pt-4">
                          <p className="text-xs text-slate-400">
                            AVAILABLE DEMO BALANCE
                          </p>
                          <p className="mt-1 text-xl font-bold text-blue-300">
                            {formatCurrency(card.available_balance)}
                          </p>
                        </div>

                      </div>
                    ))}

                  </div>
                )}
              </section>

              <footer className="pb-4 text-xs text-slate-600">
                FinCore Cards — Fictional demo data only.
              </footer>

            </div>
          )}

          {/* ===================================== */}
          {/* OTHER PAGES - PLACEHOLDERS */}
          {/* ===================================== */}


{activePage === "Analytics" && (
  <div className="p-4 md:p-8 space-y-6">

    <div>
      <h1 className="text-2xl font-bold text-white">
        Financial Analytics
      </h1>
      <p className="mt-2 text-sm text-slate-400">
        Overview of your FinCore demo financial activity.
      </p>
    </div>

    {/* Summary cards */}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

      <StatCard
        title="Total Income"
        amount={formatCurrency(stats?.total_income)}
        change="Backend API data"
        icon={ArrowDownLeft}
        positive
      />

      <StatCard
        title="Total Expenses"
        amount={formatCurrency(stats?.total_expenses)}
        change="Backend API data"
        icon={ArrowUpRight}
      />

      <StatCard
        title="Net Savings"
        amount={formatCurrency(stats?.savings)}
        change="Backend API data"
        icon={PiggyBank}
        positive
      />

      <StatCard
        title="Transactions"
        amount={transactions.length}
        change="Total recorded transactions"
        icon={ArrowLeftRight}
        positive
      />

    </div>

    {/* Cash Flow Chart */}
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      <h2 className="text-lg font-semibold text-white">
        Monthly Cash Flow
      </h2>

      <p className="mt-1 text-xs text-slate-400">
        Illustrative sample data (₹ thousands)
      </p>

      <div className="mt-6 h-72 w-full">

        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={cashFlow}>

            <defs>
              <linearGradient
                id="analyticsIncome"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>

              <linearGradient
                id="analyticsExpense"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#334155"
              strokeDasharray="4 4"
            />

            <XAxis
              dataKey="month"
              stroke="#94a3b8"
            />

            <YAxis stroke="#94a3b8" />

            <Tooltip
              contentStyle={{
                background: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "12px",
                color: "#fff"
              }}
            />

            <Area
              type="monotone"
              dataKey="income"
              stroke="#3b82f6"
              fill="url(#analyticsIncome)"
              strokeWidth={3}
            />

            <Area
              type="monotone"
              dataKey="expense"
              stroke="#a78bfa"
              fill="url(#analyticsExpense)"
              strokeWidth={3}
            />

          </AreaChart>
        </ResponsiveContainer>

      </div>
    </section>

    {/* Spending and transaction activity */}
    <div className="grid gap-6 xl:grid-cols-2">

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <h2 className="text-lg font-semibold text-white">
          Spending by Category
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          Illustrative monthly spending data
        </p>

        <div className="mt-6 space-y-6">

          {spending.map((item) => (
            <div key={item.category}>

              <div className="mb-2 flex justify-between text-sm">

                <span className="text-slate-300">
                  {item.category}
                </span>

                <span className="font-semibold text-white">
                  {formatCurrency(item.amount)}
                </span>

              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className={`h-full rounded-full ${item.color}`}
                  style={{ width: `${item.percent}%` }}
                />

              </div>

            </div>
          ))}

        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <h2 className="text-lg font-semibold text-white">
          Recent Activity
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          Latest transactions from backend
        </p>

        <div className="mt-5 space-y-4">

          {loading ? (
            <p className="text-sm text-slate-400">
              Loading transactions...
            </p>
          ) : apiError ? (
            <p className="text-sm text-red-400">
              {apiError}
            </p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-400">
              No transactions available.
            </p>
          ) : (
            transactions.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3"
              >

                <div>
                  <p className="text-sm font-medium text-white">
                    {item.description}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {item.category}
                  </p>
                </div>

                <span className="text-sm font-semibold text-white">
                  {formatCurrency(item.amount)}
                </span>

              </div>
            ))
          )}

        </div>
      </section>

    </div>

    <footer className="pb-4 text-xs text-slate-500">
      FinCore Analytics — Fictional demo financial data only.
    </footer>

  </div>
)}
        </main>
      </div>
    </div>
  );
}

export default App;
