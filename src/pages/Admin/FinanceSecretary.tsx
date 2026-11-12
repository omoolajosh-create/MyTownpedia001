import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownToLine, CheckCircle2, Download, FileText, Landmark, Plus, Search, ShieldCheck, Trash2, TrendingDown, TrendingUp, WalletCards } from 'lucide-react'
import { Layout } from '@/components/layout/Layout'
import { SEOHead } from '@/components/common/SEOHead'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'

type RecordType = 'income' | 'expense'
type RecordStatus = 'draft' | 'verified' | 'reconciled'
interface FinancialRecord {
  id: string
  record_type: RecordType
  status: RecordStatus
  transaction_date: string
  amount: number | string
  currency: string
  category: string
  description: string
  counterparty: string | null
  payment_method: string | null
  reference_number: string | null
  receipt_url: string | null
  notes: string | null
  created_at: string
}

const categories = ['Membership dues', 'Donation', 'Sponsorship', 'Grant', 'Fundraising', 'Content & media', 'Operations', 'Events', 'Transport', 'Equipment', 'Bank charges', 'Other']
const paymentMethods = ['Bank transfer', 'Cash', 'Card', 'Mobile money', 'Cheque', 'Other']
const emptyForm = { record_type: 'income' as RecordType, transaction_date: new Date().toISOString().slice(0, 10), amount: '', category: 'Membership dues', description: '', counterparty: '', payment_method: 'Bank transfer', reference_number: '', receipt_url: '', notes: '' }

const naira = (value: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2 }).format(value)
const escapeCsv = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`

export default function FinanceSecretary() {
  const { isAdmin, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [records, setRecords] = useState<FinancialRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | RecordType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all')
  const [period, setPeriod] = useState('all')

  useEffect(() => {
    if (!authLoading && !isAdmin) navigate('/')
  }, [authLoading, isAdmin, navigate])

  const fetchRecords = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('financial_records').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false })
    if (error) toast({ title: 'Could not load ledger', description: error.message, variant: 'destructive' })
    setRecords((data || []) as FinancialRecord[])
    setLoading(false)
  }, [toast])

  useEffect(() => { if (isAdmin) fetchRecords() }, [isAdmin, fetchRecords])

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase()
    return records.filter(record => {
      const matchesSearch = !query || [record.description, record.category, record.counterparty, record.reference_number].filter(Boolean).join(' ').toLowerCase().includes(query)
      const matchesType = typeFilter === 'all' || record.record_type === typeFilter
      const matchesStatus = statusFilter === 'all' || record.status === statusFilter
      const matchesPeriod = period === 'all' || record.transaction_date.startsWith(period)
      return matchesSearch && matchesType && matchesStatus && matchesPeriod
    })
  }, [period, records, search, statusFilter, typeFilter])

  const summary = useMemo(() => {
    const income = records.filter(r => r.record_type === 'income').reduce((sum, r) => sum + Number(r.amount), 0)
    const expenses = records.filter(r => r.record_type === 'expense').reduce((sum, r) => sum + Number(r.amount), 0)
    const month = new Date().toISOString().slice(0, 7)
    const monthIncome = records.filter(r => r.record_type === 'income' && r.transaction_date.startsWith(month)).reduce((sum, r) => sum + Number(r.amount), 0)
    const monthExpenses = records.filter(r => r.record_type === 'expense' && r.transaction_date.startsWith(month)).reduce((sum, r) => sum + Number(r.amount), 0)
    return { income, expenses, balance: income - expenses, monthIncome, monthExpenses, verified: records.filter(r => r.status !== 'draft').length }
  }, [records])

  const handleSave = async () => {
    if (!user || !form.description.trim() || !form.amount || Number(form.amount) <= 0) {
      toast({ title: 'Complete the required fields', description: 'Add a description and a valid amount.', variant: 'destructive' })
      return
    }
    setSaving(true)
    const { error } = await supabase.from('financial_records').insert({ ...form, amount: Number(form.amount), created_by: user.id, counterparty: form.counterparty || null, reference_number: form.reference_number || null, receipt_url: form.receipt_url || null, notes: form.notes || null })
    setSaving(false)
    if (error) {
      toast({ title: 'Could not save record', description: error.message, variant: 'destructive' })
      return
    }
    toast({ title: 'Financial record saved', description: 'The entry is now in draft status for verification.' })
    setForm(emptyForm)
    setDialogOpen(false)
    fetchRecords()
  }

  const updateStatus = async (record: FinancialRecord, status: RecordStatus) => {
    const { error } = await supabase.from('financial_records').update({ status, verified_by: status === 'draft' ? null : user?.id, verified_at: status === 'draft' ? null : new Date().toISOString() }).eq('id', record.id)
    if (error) toast({ title: 'Could not update status', description: error.message, variant: 'destructive' })
    else { toast({ title: `Record marked ${status}` }); fetchRecords() }
  }

  const deleteRecord = async (id: string) => {
    if (!window.confirm('Delete this financial record? This cannot be undone.')) return
    const { error } = await supabase.from('financial_records').delete().eq('id', id)
    if (error) toast({ title: 'Could not delete record', description: error.message, variant: 'destructive' })
    else { toast({ title: 'Record deleted' }); fetchRecords() }
  }

  const exportCsv = () => {
    const header = ['Date', 'Type', 'Status', 'Amount', 'Currency', 'Category', 'Description', 'Counterparty', 'Payment method', 'Reference', 'Notes']
    const rows = filteredRecords.map(r => [r.transaction_date, r.record_type, r.status, r.amount, r.currency, r.category, r.description, r.counterparty, r.payment_method, r.reference_number, r.notes].map(escapeCsv).join(','))
    const blob = new Blob([[header.map(escapeCsv).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `mytownpedia-finance-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url)
  }

  if (authLoading || (!isAdmin && loading)) return <Layout><div className="container py-20 text-center">Checking finance access…</div></Layout>
  if (!isAdmin) return null

  return <Layout>
    <SEOHead title="Finance Secretary Desk - MyTownpedia" description="Private financial ledger and accountability desk for MyTownpedia administrators." />
    <div className="container py-8 md:py-12">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div><div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-heritage-forest"><Landmark className="h-4 w-4" /> Finance & accountability</div><h1 className="text-4xl md:text-6xl">Finance Secretary Desk</h1><p className="mt-3 max-w-2xl text-muted-foreground">A clear, private record of every naira received, spent, verified, and reconciled for MyTownpedia.</p></div>
        <div className="flex flex-wrap gap-2"><Link to="/admin"><Button variant="outline">Back to dashboard</Button></Link><Button variant="outline" onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Export CSV</Button><Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Record transaction</Button></DialogTrigger><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Record a financial transaction</DialogTitle><DialogDescription>Enter the source or use of funds. New records start as drafts until verified.</DialogDescription></DialogHeader><div className="grid gap-4 py-2 sm:grid-cols-2"><div className="space-y-2"><Label>Record type *</Label><Select value={form.record_type} onValueChange={(value: RecordType) => setForm({ ...form, record_type: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="income">Income received</SelectItem><SelectItem value="expense">Expense paid</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label>Date *</Label><Input type="date" value={form.transaction_date} onChange={e => setForm({ ...form, transaction_date: e.target.value })} /></div><div className="space-y-2"><Label>Amount (NGN) *</Label><Input type="number" min="0.01" step="0.01" placeholder="0.00" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div><div className="space-y-2"><Label>Category *</Label><Select value={form.category} onValueChange={value => setForm({ ...form, category: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map(category => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2 sm:col-span-2"><Label>Description *</Label><Input placeholder="e.g. Annual community membership dues" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div><div className="space-y-2"><Label>Counterparty</Label><Input placeholder="Person, group, vendor or sponsor" value={form.counterparty} onChange={e => setForm({ ...form, counterparty: e.target.value })} /></div><div className="space-y-2"><Label>Payment method</Label><Select value={form.payment_method} onValueChange={value => setForm({ ...form, payment_method: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{paymentMethods.map(method => <SelectItem key={method} value={method}>{method}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Reference number</Label><Input placeholder="Receipt, transfer or invoice ID" value={form.reference_number} onChange={e => setForm({ ...form, reference_number: e.target.value })} /></div><div className="space-y-2"><Label>Receipt link</Label><Input type="url" placeholder="Optional secure document link" value={form.receipt_url} onChange={e => setForm({ ...form, receipt_url: e.target.value })} /></div><div className="space-y-2 sm:col-span-2"><Label>Notes</Label><Textarea placeholder="Add context for the reviewer or future report" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div></div><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save draft'}</Button></DialogFooter></DialogContent></Dialog></div>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Card className="border-heritage-forest/20 bg-heritage-forest/5"><CardHeader className="pb-2"><CardDescription>Total income</CardDescription><CardTitle className="flex items-center justify-between text-2xl text-heritage-forest">{naira(summary.income)}<TrendingUp className="h-5 w-5" /></CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">All recorded receipts</p></CardContent></Card><Card className="border-heritage-sunset/20 bg-heritage-sunset/5"><CardHeader className="pb-2"><CardDescription>Total expenses</CardDescription><CardTitle className="flex items-center justify-between text-2xl text-heritage-sunset">{naira(summary.expenses)}<TrendingDown className="h-5 w-5" /></CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">All recorded spending</p></CardContent></Card><Card className="border-heritage-gold/30 bg-heritage-gold/10"><CardHeader className="pb-2"><CardDescription>Net position</CardDescription><CardTitle className="flex items-center justify-between text-2xl text-heritage-earth">{naira(summary.balance)}<WalletCards className="h-5 w-5" /></CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">Income less expenses</p></CardContent></Card><Card><CardHeader className="pb-2"><CardDescription>Current month</CardDescription><CardTitle className="text-2xl">{naira(summary.monthIncome - summary.monthExpenses)}</CardTitle></CardHeader><CardContent><p className="text-xs text-muted-foreground">{summary.verified} verified or reconciled records</p></CardContent></Card></div>

      <Card className="mb-6"><CardContent className="flex flex-col gap-3 p-4 lg:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search descriptions, people, categories or references" value={search} onChange={e => setSearch(e.target.value)} /></div><Select value={typeFilter} onValueChange={(value: 'all' | RecordType) => setTypeFilter(value)}><SelectTrigger className="lg:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem><SelectItem value="income">Income</SelectItem><SelectItem value="expense">Expenses</SelectItem></SelectContent></Select><Select value={statusFilter} onValueChange={(value: 'all' | RecordStatus) => setStatusFilter(value)}><SelectTrigger className="lg:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="draft">Draft</SelectItem><SelectItem value="verified">Verified</SelectItem><SelectItem value="reconciled">Reconciled</SelectItem></SelectContent></Select><Input className="lg:w-40" type="month" value={period === 'all' ? '' : period} onChange={e => setPeriod(e.target.value || 'all')} /></CardContent></Card>

      <Card><CardHeader><div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between"><div><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />Financial ledger</CardTitle><CardDescription>{filteredRecords.length} of {records.length} records shown. Keep receipts and references attached for accountability.</CardDescription></div><Badge variant="outline" className="w-fit gap-1"><ShieldCheck className="h-3.5 w-3.5 text-heritage-forest" />Admin-only records</Badge></div></CardHeader><CardContent>{loading ? <div className="py-12 text-center text-muted-foreground">Loading ledger…</div> : filteredRecords.length === 0 ? <div className="rounded-xl border border-dashed p-12 text-center"><ArrowDownToLine className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><h3 className="font-semibold">No records found</h3><p className="mt-1 text-sm text-muted-foreground">Start documenting income and expenses with the Record transaction button.</p></div> : <div className="space-y-3">{filteredRecords.map(record => <div key={record.id} className="rounded-xl border p-4 transition-colors hover:bg-muted/30"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="flex min-w-0 items-start gap-3"><div className={`mt-1 rounded-full p-2 ${record.record_type === 'income' ? 'bg-heritage-forest/10 text-heritage-forest' : 'bg-heritage-sunset/10 text-heritage-sunset'}`}>{record.record_type === 'income' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}</div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{record.description}</h3><Badge variant={record.status === 'draft' ? 'outline' : 'default'} className={record.status === 'reconciled' ? 'bg-heritage-forest' : ''}>{record.status}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{record.transaction_date} · {record.category}{record.counterparty ? ` · ${record.counterparty}` : ''}{record.reference_number ? ` · Ref ${record.reference_number}` : ''}</p>{record.notes && <p className="mt-2 text-sm text-muted-foreground">{record.notes}</p>}</div></div><div className="flex items-center justify-between gap-5 lg:justify-end"><div className={`text-right text-lg font-bold ${record.record_type === 'income' ? 'text-heritage-forest' : 'text-heritage-sunset'}`}>{record.record_type === 'income' ? '+' : '-'}{naira(Number(record.amount))}<div className="text-xs font-normal text-muted-foreground">{record.payment_method || 'Method not added'}</div></div><div className="flex gap-1">{record.status === 'draft' && <Button size="sm" variant="outline" onClick={() => updateStatus(record, 'verified')}><CheckCircle2 className="mr-1 h-4 w-4" />Verify</Button>}{record.status === 'verified' && <Button size="sm" variant="outline" onClick={() => updateStatus(record, 'reconciled')}>Reconcile</Button>}<Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteRecord(record.id)} aria-label="Delete record"><Trash2 className="h-4 w-4" /></Button></div></div></div></div>)}</div>}</CardContent></Card>
      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Internal control note: this desk records information provided by the Finance Secretary. It is not a bank account, payment processor, tax filing system, or substitute for independent review. Export a monthly CSV and retain supporting receipts according to your organisation’s policy.</p>
    </div>
  </Layout>
}
