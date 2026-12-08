import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Heart,
  HandHeart,
  Mail,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { BadgePremium } from '@/components/ui/badge-premium'
import { Layout } from '@/components/layout/Layout'
import { SEOHead } from '@/components/common/SEOHead'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase'

const supportAreas = [
  {
    icon: BarChart3,
    title: 'Keep useful information moving',
    description: 'Support the work that helps residents find relevant news, scholarships, jobs, grants, and public opportunities in one place.',
  },
  {
    icon: Users,
    title: 'Help communities be seen',
    description: 'Your support helps us document town stories, heritage, events, local businesses, and community voices for a wider audience.',
  },
  {
    icon: Sparkles,
    title: 'Build better community tools',
    description: 'Gifts and sponsorships can help improve the platform, accessibility, research, moderation, and responsible publishing.',
  },
]

const accountabilityPoints = [
  'Support is recorded and reviewed through the platform’s finance accountability process.',
  'Updates can be shared through the public impact and community channels.',
  'We use verified payment flows only and do not publish unconfirmed account details.',
]

export default function Support() {
  const { toast } = useToast()
  const [amount, setAmount] = useState('')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSupportSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !email.trim()) {
      toast({ title: 'Add a valid amount and email', description: 'These details are needed to open the secure payment page.', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      const { data, error } = await supabase.functions.invoke('platform-support-initialize', {
        body: { amount: numericAmount, email, donorName: anonymous ? 'Anonymous' : name, donorMessage: message, isAnonymous: anonymous },
      })
      if (error) throw error
      if (!data?.authorizationUrl) throw new Error('Payment page could not be created')
      window.location.href = data.authorizationUrl
    } catch (error) {
      console.error('Error initiating platform support payment:', error)
      toast({ title: 'Payment could not be started', description: 'Please try again or contact us about sponsorship.', variant: 'destructive' })
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <SEOHead
        title="Support MyTownpedia"
        description="Help MyTownpedia preserve Ekiti stories and make trusted community news, opportunities, and heritage easier to find."
        type="website"
      />

      <main>
        <section className="relative overflow-hidden bg-gradient-mesh-warm py-20 md:py-28">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-heritage-gold/10 blur-3xl" />
          <div className="container relative mx-auto px-4">
            <div className="mx-auto max-w-4xl text-center">
              <BadgePremium variant="premium" className="mb-5">
                <HandHeart className="mr-2 h-4 w-4" />
                Support a community-built platform
              </BadgePremium>
              <h1 className="font-serif text-4xl font-bold tracking-tight text-foreground md:text-6xl">
                Help MyTownpedia keep Ekiti connected.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
                MyTownpedia exists to make local knowledge easier to find and easier to trust. If this work matters to you, you can help us sustain it, improve it, or grow it with the communities we serve.
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="shadow-lg">
                  <Link to="/crowdfunding">
                    Support a community campaign
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="mailto:araromiobo.heritage@gmail.com?subject=MyTownpedia%20sponsorship%20interest">
                    Discuss sponsorship
                    <Mail className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
              <p className="mx-auto mt-5 max-w-xl text-xs text-muted-foreground">
                Platform support uses the same verified Paystack account as campaign donations, but it is recorded separately as a MyTownpedia support gift.
              </p>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto mb-12 max-w-3xl text-center">
              <span className="text-sm font-medium uppercase tracking-wide text-primary">Where support goes</span>
              <h2 className="mt-3 font-serif text-3xl font-bold md:text-4xl">Small gifts can keep useful work available to everyone.</h2>
              <p className="mt-4 text-muted-foreground">Support helps us protect the quality of the information and the dignity of the communities represented here.</p>
            </div>
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
              {supportAreas.map((area) => (
                <Card key={area.title} className="h-full border-border/70 shadow-sm transition-shadow hover:shadow-lg">
                  <CardContent className="p-7">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <area.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-serif text-xl font-bold">{area.title}</h3>
                    <p className="mt-3 leading-relaxed text-muted-foreground">{area.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-muted/30 py-16 md:py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[0.9fr_1.1fr] md:items-start">
              <div>
                <span className="text-sm font-medium uppercase tracking-wide text-primary">Give online</span>
                <h2 className="mt-3 font-serif text-3xl font-bold md:text-4xl">Support the platform directly.</h2>
                <p className="mt-4 leading-relaxed text-muted-foreground">Choose an amount and continue to Paystack’s secure payment page. Your gift is separate from donations made to a community campaign.</p>
                <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-5 text-sm leading-relaxed text-muted-foreground">
                  MyTownpedia is currently operated by <strong className="text-foreground">Olaiya Joshua Oluwasegun</strong> while a dedicated organisation account is being arranged. Payment confirmation and support records are retained for internal accountability.
                </div>
              </div>
              <Card className="border-border/70 shadow-lg">
                <CardContent className="p-6 md:p-8">
                  <form onSubmit={handleSupportSubmit} className="space-y-4">
                    <div><Label htmlFor="supportAmount">Amount (NGN) *</Label><Input id="supportAmount" type="number" min="100" step="1" placeholder="e.g. 5000" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div>
                    <div><Label htmlFor="supportEmail">Email address *</Label><Input id="supportEmail" type="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
                    <div><Label htmlFor="supportName">Name</Label><Input id="supportName" placeholder="Your name" value={name} onChange={(event) => setName(event.target.value)} disabled={anonymous} /></div>
                    <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="rounded" />Give anonymously</label>
                    <div><Label htmlFor="supportMessage">Message (optional)</Label><Textarea id="supportMessage" placeholder="Leave a message of support" value={message} onChange={(event) => setMessage(event.target.value)} /></div>
                    <Button type="submit" className="w-full" disabled={submitting}><Heart className="mr-2 h-4 w-4 fill-current" />{submitting ? 'Opening secure payment…' : 'Support MyTownpedia with Paystack'}</Button>
                    <p className="text-center text-xs text-muted-foreground">Secure payment powered by Paystack. No bank account details are published here.</p>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="bg-[#304943] py-16 text-[#f7f3ec] md:py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_0.9fr] md:items-center">
              <div>
                <div className="flex items-center gap-3 text-[#e4b27b]">
                  <ShieldCheck className="h-6 w-6" />
                  <span className="text-sm font-medium uppercase tracking-wide">Trust and accountability</span>
                </div>
                <h2 className="mt-4 font-serif text-3xl font-bold md:text-5xl">Support should be easy to understand.</h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#f7f3ec]/75">
                  We are building MyTownpedia so supporters can see what the platform does, how community projects are supported, and how financial records are reviewed internally.
                </p>
              </div>
              <Card className="border-white/15 bg-white/10 text-[#f7f3ec] backdrop-blur-sm">
                <CardContent className="p-7">
                  <div className="space-y-5">
                    {accountabilityPoints.map((point) => (
                      <div key={point} className="flex gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#e4b27b]" />
                        <p className="text-sm leading-relaxed text-[#f7f3ec]/80">{point}</p>
                      </div>
                    ))}
                  </div>
                  <Button asChild variant="outline" className="mt-7 w-full border-[#e4b27b]/50 bg-transparent text-[#f7f3ec] hover:bg-[#e4b27b] hover:text-[#1e2926]">
                    <Link to="/impact">
                      See our public impact work
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="container mx-auto px-4">
            <Card className="mx-auto max-w-5xl overflow-hidden border-primary/20 bg-primary/5">
              <CardContent className="grid gap-8 p-8 md:grid-cols-[1fr_auto] md:items-center md:p-10">
                <div>
                  <div className="flex items-center gap-2 text-primary">
                    <Heart className="h-5 w-5 fill-current" />
                    <span className="text-sm font-semibold uppercase tracking-wide">You can also help without giving money</span>
                  </div>
                  <h2 className="mt-3 font-serif text-3xl font-bold">Share a story. Verify an opportunity. Tell a town.</h2>
                  <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">
                    Community knowledge is part of the platform’s value. You can support MyTownpedia by contributing responsibly and helping people discover trusted information.
                  </p>
                </div>
                <Button asChild size="lg">
                  <Link to="/about">
                    Learn about MyTownpedia
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="pb-20">
          <div className="container mx-auto px-4 text-center">
            <Megaphone className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-4 font-serif text-2xl font-bold">Interested in a larger partnership?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Schools, businesses, community groups, diaspora supporters, and development partners can contact us to discuss a suitable sponsorship or collaboration.</p>
            <Button asChild variant="link" className="mt-3">
              <a href="mailto:araromiobo.heritage@gmail.com?subject=MyTownpedia%20partnership%20enquiry">
                araromiobo.heritage@gmail.com
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </section>
      </main>
    </Layout>
  )
}
