import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
  Shield, Bell, BarChart3, Map, FileText, Activity, Users,
  Globe, Clock, CheckCircle, ArrowRight, Star,
  Phone, Mail, MapPin, Play, Download, TrendingUp,
  AlertTriangle, BookOpen, RefreshCw, Eye, Search,
  Filter, Save, PieChart, Send, Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import Navbar from '@/components/landing/Navbar';
import SectionHeader from '@/components/landing/SectionHeader';
import Footer from '@/components/landing/Footer';
import PricingCard from '@/components/landing/PricingCard';
import FAQ from '@/components/landing/Faq';

function FadeIn({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerChildren({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Counter({ end, suffix = '', duration = 2 }: { end: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const increment = end / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [isInView, end, duration]);

  return <span ref={ref}>{count}{suffix}</span>;
}

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const announcementDismissedKey = 'safetrack-announcement-dismissed';

const faqItems = [
  { question: 'What is SafeTrack?', answer: 'SafeTrack is a security monitoring intelligence system designed specifically for organizations operating in Somalia. We provide real-time incident monitoring, verified security reports, and actionable intelligence to help organizations make informed security decisions.' },
  { question: 'How does SafeTrack verify incidents?', answer: 'Our team of professional analysts in Mogadishu cross-references information from multiple trusted sources, including field reports, official statements, and our network of vetted contacts. Every incident undergoes a strict verification process before being published.' },
  { question: 'Who can benefit from SafeTrack?', answer: 'UN agencies, international and local NGOs, embassies, government institutions, private security firms, airlines, banks, telecommunications companies, and any organization operating across Somalia that requires reliable security intelligence.' },
  { question: 'How quickly are incidents reported?', answer: 'Priority incidents are flagged and verified within minutes. Our 24/7 monitoring team ensures that critical security information reaches subscribers as quickly as possible through our alert system.' },
  { question: 'Can I try SafeTrack before subscribing?', answer: 'Yes. We offer a free tier with limited access to our platform, including sample reports and a preview of current incidents. This allows you to evaluate the quality and relevance of our intelligence.' },
  { question: 'What areas of Somalia does SafeTrack cover?', answer: 'We provide comprehensive coverage across all Federal Member States of Somalia, including Puntland, Jubaland, South West, Galmudug, Hirshabelle, and Benadir. Our coverage includes major cities, districts, and key transportation routes.' },
];

const testimonials = [
  { quote: 'SafeTrack has transformed our security planning in Somalia. The verified incident reports allow us to make informed decisions about staff movements and program implementation.', author: 'Security Manager', org: 'International NGO', role: 'Regional Security Advisor' },
  { quote: 'The real-time alerts and comprehensive coverage across all regions of Somalia make SafeTrack an indispensable tool for our operations.', author: 'Operations Director', org: 'UN Agency', role: 'Head of Field Operations' },
  { quote: 'We rely on SafeTrack daily for threat assessments and route planning. The platform\'s accuracy and timeliness are exceptional.', author: 'Security Coordinator', org: 'Embassy', role: 'Regional Security Officer' },
  { quote: 'The detailed reports and analytics have significantly improved our situational awareness. An essential platform for anyone working in Somalia.', author: 'Program Director', org: 'Humanitarian Organization', role: 'Country Director' },
  { quote: 'SafeTrack\'s professional analysis and verified reporting give us the confidence to make critical security decisions quickly.', author: 'Chief of Security', org: 'Private Security Firm', role: 'Director of Operations' },
];

const blogPosts = [
  { category: 'Security Analysis', title: 'Regional Security Trends in Mogadishu: Q2 Analysis', date: 'Jun 28, 2026', author: 'SafeTrack Analysis Team' },
  { category: 'Operational Advisory', title: 'Route Security Assessment: Mogadishu to Baidoa Corridor', date: 'Jun 25, 2026', author: 'Field Intelligence Unit' },
  { category: 'Monthly Briefing', title: 'Somalia Security Landscape: June 2026 Brief', date: 'Jun 22, 2026', author: 'Strategic Analysis Division' },
];

const pricingPlans = [
  {
    name: 'Free', price: '$0', period: 'month', description: 'For individual evaluators',
    features: [
      { text: 'Basic dashboard access', included: true },
      { text: 'Sample incident reports', included: true },
      { text: 'Limited regional coverage', included: true },
      { text: 'Weekly email digest', included: true },
      { text: 'Real-time alerts', included: false },
      { text: 'Custom reports', included: false },
      { text: 'API access', included: false },
      { text: 'Priority support', included: false },
    ],
    ctaText: 'Get Started', ctaHref: '/register',
  },
  {
    name: 'Professional', price: '$499', period: 'month', description: 'For organizations with active operations', highlighted: true, badge: 'Most Popular',
    features: [
      { text: 'Full dashboard access', included: true },
      { text: 'Unlimited incident reports', included: true },
      { text: 'All regions & districts', included: true },
      { text: 'Real-time alerts', included: true },
      { text: 'Daily & weekly reports', included: true },
      { text: 'Email & PDF reports', included: true },
      { text: 'Historical data access', included: true },
      { text: 'API access', included: true },
      { text: 'Dedicated analyst support', included: true },
    ],
    ctaText: 'Start Trial', ctaHref: '/register',
  },
  {
    name: 'Enterprise', price: 'Custom', description: 'For large organizations with complex requirements',
    features: [
      { text: 'Everything in Professional', included: true },
      { text: 'Custom integration', included: true },
      { text: 'Dedicated account manager', included: true },
      { text: 'Custom report templates', included: true },
      { text: 'On-site training', included: true },
      { text: 'SLA guarantee', included: true },
      { text: 'Multi-user access', included: true },
      { text: 'Priority 24/7 support', included: true },
    ],
    ctaText: 'Contact Sales', ctaHref: '/contact',
  },
];

const audienceCards = [
  { icon: Globe, title: 'UN Agencies', desc: 'Safety and security for UN personnel, assets, and program delivery across Somalia.' },
  { icon: Users, title: 'International NGOs', desc: 'Operational security intelligence for humanitarian and development organizations.' },
  { icon: Users, title: 'Local NGOs', desc: 'Affordable access to professional security monitoring for Somali organizations.' },
  { icon: Shield, title: 'Embassies', desc: 'Diplomatic security monitoring and threat assessment for foreign missions.' },
  { icon: Shield, title: 'Government', desc: 'Supporting Somali government institutions with security intelligence.' },
  { icon: Shield, title: 'Private Security', desc: 'Professional intelligence support for security operations.' },
  { icon: Map, title: 'Airlines & Aviation', desc: 'Aviation security intelligence for operators serving Somali airspace.' },
  { icon: BarChart3, title: 'Banking & Finance', desc: 'Security monitoring for financial institutions operating in Somalia.' },
  { icon: Activity, title: 'Telecommunications', desc: 'Infrastructure security intelligence for telecom networks.' },
  { icon: Shield, title: 'Construction', desc: 'Project security assessments for construction and development projects.' },
  { icon: Globe, title: 'Oil & Gas', desc: 'Security intelligence for energy sector exploration and operations.' },
  { icon: TrendingUp, title: 'Logistics & Transport', desc: 'Route security assessments and logistics corridor monitoring.' },
];

const whyCards = [
  { icon: CheckCircle, title: 'Verified Intelligence', desc: 'Every incident is verified by professional analysts before publication. We prioritize accuracy over speed.' },
  { icon: Bell, title: 'Rapid Alerts', desc: 'Critical incidents are flagged in real-time with detailed assessments, allowing immediate operational response.' },
  { icon: Eye, title: 'Operational Awareness', desc: 'Comprehensive regional monitoring provides the context needed for informed decision-making.' },
  { icon: FileText, title: 'Reliable Reporting', desc: 'Professional daily, weekly, and monthly reports with actionable insights and trend analysis.' },
  { icon: Map, title: 'Local Expertise', desc: 'Our team in Mogadishu brings deep understanding of Somalia\'s security landscape and regional dynamics.' },
  { icon: Users, title: 'Professional Analysts', desc: 'Experienced security professionals with extensive field experience across all Somali regions.' },
];

const capabilities = [
  { icon: Activity, title: 'Dashboard', desc: 'Centralized command center with real-time overview of incidents, alerts, and regional status.' },
  { icon: AlertTriangle, title: 'Incident Monitoring', desc: 'Track, verify, and analyze security incidents across all regions of Somalia.' },
  { icon: Bell, title: 'Alerts', desc: 'Customizable alert system for immediate notification of critical security events.' },
  { icon: Map, title: 'Regional Analysis', desc: 'Comprehensive regional security assessments with historical context and trend data.' },
  { icon: BarChart3, title: 'Access Severity', desc: 'Five-level severity rating system providing clear operational guidance for each region.' },
  { icon: FileText, title: 'Reports', desc: 'Professional intelligence reports from daily summaries to quarterly strategic assessments.' },
  { icon: PieChart, title: 'Analytics', desc: 'Interactive data visualization and trend analysis for security pattern recognition.' },
  { icon: BookOpen, title: 'Blog & Analysis', desc: 'Expert security analysis, operational advisories, and situational reports.' },
  { icon: Map, title: 'Maps', desc: 'Interactive security maps with incident locations, routes, and regional coverage data.' },
  { icon: Bell, title: 'Notifications', desc: 'Multi-channel notifications via platform, email, and SMS for critical updates.' },
  { icon: Download, title: 'PDF Reports', desc: 'Downloadable professional reports suitable for briefings, documentation, and compliance.' },
  { icon: Search, title: 'Historical Search', desc: 'Search and filter through our comprehensive database of verified incidents and reports.' },
  { icon: Filter, title: 'Advanced Filters', desc: 'Powerful filtering by region, severity, date range, incident type, and more.' },
  { icon: Save, title: 'Saved Views', desc: 'Customizable saved views for quick access to your most relevant intelligence.' },
  { icon: RefreshCw, title: 'Export', desc: 'Export data and reports in multiple formats for integration with your systems.' },
];

const regionData = [
  { name: 'Benadir', cities: 12, incidents: 248, status: 'high' as const },
  { name: 'Puntland', cities: 8, incidents: 156, status: 'medium' as const },
  { name: 'Jubaland', cities: 6, incidents: 134, status: 'medium' as const },
  { name: 'South West', cities: 5, incidents: 98, status: 'medium' as const },
  { name: 'Galmudug', cities: 5, incidents: 87, status: 'low' as const },
  { name: 'Hirshabelle', cities: 4, incidents: 72, status: 'low' as const },
];

const severityLevels = [
  { level: 1, name: 'Low', color: 'bg-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400', desc: 'Standard security precautions. Normal operational environment with minimal risk.' },
  { level: 2, name: 'Moderate', color: 'bg-amber-500', bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-400', desc: 'Increased vigilance required. Enhanced security measures recommended for travel and operations.' },
  { level: 3, name: 'Elevated', color: 'bg-orange-500', bg: 'bg-orange-500/10 border-orange-500/20', text: 'text-orange-400', desc: 'Significant security concerns. Non-essential activities should be reviewed.' },
  { level: 4, name: 'High', color: 'bg-red-500', bg: 'bg-red-500/10 border-red-500/20', text: 'text-red-400', desc: 'Critical threat environment. Only essential operations with enhanced security measures.' },
  { level: 5, name: 'Critical', color: 'bg-red-600', bg: 'bg-red-600/10 border-red-600/20', text: 'text-red-500', desc: 'Extreme threat. Operations suspended. Immediate evacuation may be required.' },
];

export default function LandingPage() {
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const { scrollYProgress } = useScroll();
  useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  const [cfName, setCfName] = useState('');
  const [cfOrg, setCfOrg] = useState('');
  const [cfEmail, setCfEmail] = useState('');
  const [cfPhone, setCfPhone] = useState('');
  const [cfSubject, setCfSubject] = useState('General Inquiry');
  const [cfMessage, setCfMessage] = useState('');
  const [cfLoading, setCfLoading] = useState(false);
  const [cfSuccess, setCfSuccess] = useState(false);
  const [cfError, setCfError] = useState('');
  const [cfErrors, setCfErrors] = useState<Record<string, string>>({});

  const [demoActiveTab, setDemoActiveTab] = useState('Dashboard');

  useEffect(() => {
    const dismissed = localStorage.getItem(announcementDismissedKey);
    if (dismissed) setAnnouncementVisible(false);
  }, []);

  const dismissAnnouncement = () => {
    setAnnouncementVisible(false);
    localStorage.setItem(announcementDismissedKey, 'true');
  };

  function validateContact() {
    const errs: Record<string, string> = {};
    if (!cfName.trim()) errs.name = 'Name is required';
    if (!cfOrg.trim()) errs.org = 'Organization is required';
    if (!cfEmail.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfEmail)) errs.email = 'Invalid email address';
    if (!cfMessage.trim()) errs.message = 'Message is required';
    setCfErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setCfError('');
    setCfSuccess(false);
    if (!validateContact()) return;
    setCfLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setCfLoading(false);
    setCfSuccess(true);
    setCfName('');
    setCfOrg('');
    setCfEmail('');
    setCfPhone('');
    setCfSubject('General Inquiry');
    setCfMessage('');
  }

  return (
    <div className="min-h-screen bg-white dark:bg-surface-950">
      <Navbar />

      {/* Announcement Bar */}
      <AnimatePresence>
        {announcementVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="fixed top-0 left-0 right-0 z-[60] pt-16 lg:pt-20"
          >
            <div className="bg-safetrack-600 text-white py-2.5 px-4">
              <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-sm">
                <Shield className="w-4 h-4 flex-shrink-0" />
                <span className="font-medium">Trusted Security Monitoring for Organizations Operating Across Somalia</span>
                <button onClick={() => scrollToSection('features')} className="hidden sm:inline-flex items-center gap-1 text-white/80 hover:text-white underline underline-offset-2 font-medium">
                  Learn More <ArrowRight className="w-3 h-3" />
                </button>
                <button onClick={dismissAnnouncement} className="ml-2 text-white/60 hover:text-white" aria-label="Dismiss">&times;</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-16 lg:pt-20" id="hero">
        <div className="absolute inset-0 bg-gradient-to-br from-safetrack-50 via-white to-blue-50 dark:from-safetrack-950/30 dark:via-surface-950 dark:to-surface-950" />
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', backgroundSize: '40px 40px' }} />
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-safetrack-200 dark:bg-safetrack-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-200 dark:bg-blue-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-safetrack-500/10 border border-safetrack-500/20 rounded-full text-safetrack-600 dark:text-safetrack-400 text-sm font-medium mb-6">
                <Shield className="w-4 h-4" />
                Somalia Security Monitoring Intelligence System
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-gray-900 dark:text-white tracking-tight leading-[1.1] mb-6">
                Security Monitoring
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-safetrack-600 to-blue-600 dark:from-safetrack-400 dark:to-blue-400"> Intelligence System</span>
                <span className="block text-gray-900 dark:text-white">for Somalia</span>
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 dark:text-surface-400 max-w-xl mb-8 leading-relaxed">
                Real-time monitoring, verified security incidents, regional access analysis, and intelligence reporting supporting organizations operating across Somalia.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <Link to="/register">
                  <Button size="lg" className="px-8 text-base">
                    Start Free Trial <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg" className="px-8 text-base">
                    Request Demo
                  </Button>
                </Link>
                <button
                  onClick={() => scrollToSection('platform-tour')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-gray-700 dark:text-surface-300 hover:text-gray-900 dark:hover:text-white rounded-lg border border-gray-300 dark:border-surface-600 hover:bg-gray-50 dark:hover:bg-surface-800 transition-all duration-200"
                >
                  <Play className="w-4 h-4" /> Watch Platform Tour
                </button>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {['UN Agencies', 'NGOs', 'Embassies', 'Government', 'Private Security'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-surface-500">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> {item}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-surface-700 bg-white dark:bg-surface-900">
                <div className="p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-500" />
                      <div className="w-3 h-3 rounded-full bg-amber-500" />
                      <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    </div>
                    <span className="text-xs font-medium text-gray-500 dark:text-surface-500">SafeTrack Dashboard</span>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Live</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="bg-safetrack-50 dark:bg-safetrack-500/5 rounded-lg p-3 border border-safetrack-100 dark:border-safetrack-500/10">
                      <div className="text-xs text-gray-500 dark:text-surface-500 mb-1">Active Incidents</div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white">23</div>
                    </div>
                    <div className="bg-amber-50 dark:bg-amber-500/5 rounded-lg p-3 border border-amber-100 dark:border-amber-500/10">
                      <div className="text-xs text-gray-500 dark:text-surface-500 mb-1">High Severity</div>
                      <div className="text-xl font-bold text-amber-600 dark:text-amber-400">7</div>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-500/5 rounded-lg p-3 border border-emerald-100 dark:border-emerald-500/10">
                      <div className="text-xs text-gray-500 dark:text-surface-500 mb-1">Verified Today</div>
                      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">12</div>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-500/5 rounded-lg p-3 border border-blue-100 dark:border-blue-500/10">
                      <div className="text-xs text-gray-500 dark:text-surface-500 mb-1">Regions Covered</div>
                      <div className="text-xl font-bold text-blue-600 dark:text-blue-400">6</div>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-surface-800/50 rounded-lg p-3 border border-gray-100 dark:border-surface-700">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-gray-700 dark:text-surface-300">Recent Incidents</span>
                      <span className="text-xs text-safetrack-500">View all</span>
                    </div>
                    {[
                      { region: 'Mogadishu', status: 'High', time: '2m ago', color: 'text-red-500' },
                      { region: 'Kismayo', status: 'Medium', time: '15m ago', color: 'text-amber-500' },
                      { region: 'Baidoa', status: 'Low', time: '1h ago', color: 'text-emerald-500' },
                    ].map((incident) => (
                      <div key={incident.region} className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-surface-700 last:border-0">
                        <div className="flex items-center gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full ${incident.color.replace('text', 'bg')}`} />
                          <span className="text-xs text-gray-700 dark:text-surface-300">{incident.region}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs font-medium ${incident.color}`}>{incident.status}</span>
                          <span className="text-xs text-gray-400">{incident.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -right-4 w-full h-full rounded-2xl border border-gray-200 dark:border-surface-700 -z-10" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Customer Logos */}
      <section className="py-16 border-y border-gray-100 dark:border-surface-800 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-semibold text-gray-400 dark:text-surface-600 tracking-widest uppercase mb-8">Trusted by leading organizations operating in Somalia</p>
          <div className="flex overflow-hidden">
            <motion.div
              className="flex gap-12 sm:gap-20 items-center flex-shrink-0"
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            >
              {[...Array(2)].map((_, setIdx) => (
                <div key={setIdx} className="flex gap-12 sm:gap-20 items-center">
                  {['UN', 'NGO', 'Embassy', 'Humanitarian', 'Logistics', 'Telecom', 'Banking', 'Aviation'].map((name) => (
                    <div key={name} className="flex items-center gap-2 text-gray-300 dark:text-surface-700 flex-shrink-0">
                      <Shield className="w-5 h-5" />
                      <span className="text-sm font-bold whitespace-nowrap">{name}</span>
                    </div>
                  ))}
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Why SafeTrack */}
      <section id="features" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Why SafeTrack"
              title="Security Intelligence You Can Trust"
              description="Professional monitoring and verified reporting by analysts with deep knowledge of Somalia's security landscape."
            />
          </FadeIn>
          <StaggerChildren className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyCards.map((card) => (
              <StaggerItem key={card.title}>
                <div className="group p-6 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 hover:shadow-lg hover:shadow-safetrack-500/5 transition-all duration-300 h-full">
                  <div className="p-3 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-lg w-fit mb-4 group-hover:scale-110 transition-transform duration-300">
                    <card.icon className="w-6 h-6 text-safetrack-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{card.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-surface-400 leading-relaxed">{card.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Designed For */}
      <section id="solutions" className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Designed For"
              title="Built for Organizations Operating in Somalia"
              description="Our platform serves a wide range of organizations requiring reliable security intelligence."
            />
          </FadeIn>
          <StaggerChildren className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {audienceCards.map((card) => (
              <StaggerItem key={card.title}>
                <div className="group p-5 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 hover:shadow-md transition-all duration-300">
                  <div className="p-2.5 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-lg w-fit mb-3 group-hover:scale-110 transition-transform duration-300">
                    <card.icon className="w-5 h-5 text-safetrack-500" />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{card.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-surface-400 leading-relaxed">{card.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Platform Capabilities */}
      <section id="capabilities" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Platform Capabilities"
              title="Comprehensive Security Monitoring Platform"
              description="Everything your team needs to monitor, analyze, and respond to security incidents across Somalia."
            />
          </FadeIn>
          <StaggerChildren className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {capabilities.map((cap) => (
              <StaggerItem key={cap.title}>
                <div className="group p-5 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 hover:shadow-md transition-all duration-300">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-lg group-hover:scale-110 transition-transform duration-300">
                      <cap.icon className="w-4 h-4 text-safetrack-500" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{cap.title}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-surface-400 leading-relaxed pl-11">{cap.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Interactive Dashboard Showcase */}
      <section id="platform-tour" className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Platform Tour"
              title="See the Platform in Action"
              description="Explore our intuitive interface designed for rapid security assessment and decision-making."
            />
          </FadeIn>
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative mx-auto max-w-5xl"
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-surface-700 bg-white dark:bg-surface-900">
              <div className="flex items-center gap-1.5 px-4 py-3 bg-gray-100 dark:bg-surface-800 border-b border-gray-200 dark:border-surface-700">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <div className="flex-1 text-center">
                  <div className="inline-flex items-center gap-1 px-3 py-1 bg-white dark:bg-surface-700 rounded-md text-xs text-gray-500 dark:text-surface-400 border border-gray-200 dark:border-surface-600">
                    <Shield className="w-3 h-3" /> app.safetrack.so/dashboard
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-4 mb-6 border-b border-gray-100 dark:border-surface-700 pb-4 overflow-x-auto">
                  {['Dashboard', 'Incidents', 'Reports', 'Map', 'Alerts', 'Analytics'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setDemoActiveTab(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                        demoActiveTab === tab
                          ? 'bg-safetrack-500 text-white'
                          : 'text-gray-500 dark:text-surface-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-surface-800'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={demoActiveTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      {[12, 7, 248].map((val, i) => (
                        <div key={i} className="bg-gray-50 dark:bg-surface-800/50 rounded-lg p-3 border border-gray-100 dark:border-surface-700">
                          <div className="text-xs text-gray-500 dark:text-surface-500 mb-1">{['Verified Today', 'Active Alerts', 'Total Incidents'][i]}</div>
                          <div className="text-lg font-bold text-gray-900 dark:text-white">{val}</div>
                        </div>
                      ))}
                    </div>
                    <div className="bg-gray-50 dark:bg-surface-800/30 rounded-lg p-4 border border-gray-100 dark:border-surface-700">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-gray-700 dark:text-surface-300">{demoActiveTab} Overview</span>
                        <span className="text-xs text-safetrack-500">Last 7 days</span>
                      </div>
                      <div className="flex items-end gap-1 h-24">
                        {[40, 65, 35, 80, 55, 45, 70].map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1">
                            <motion.div
                              initial={{ height: 0 }}
                              whileInView={{ height: h }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.5, delay: i * 0.1 }}
                              className="w-full bg-safetrack-500/80 rounded-t-sm max-w-6"
                            />
                            <span className="text-[10px] text-gray-400">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 w-full h-full rounded-2xl border border-gray-200 dark:border-surface-700 -z-10" />
          </motion.div>
        </div>
      </section>

      {/* Somalia Coverage */}
      <section id="coverage" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Somalia Coverage"
              title="Comprehensive Regional Monitoring"
              description="Real-time security intelligence across all Federal Member States of Somalia."
            />
          </FadeIn>
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <FadeIn>
              <div className="relative aspect-square max-w-md mx-auto lg:mx-0">
                <svg viewBox="0 0 400 600" className="w-full h-full" fill="none">
                  <path d="M200 50 L280 180 L280 320 L200 500 L120 320 L120 180 Z" className="fill-safetrack-100 dark:fill-safetrack-500/10 stroke-safetrack-300 dark:stroke-safetrack-500/30" strokeWidth="2"/>
                  <text x="200" y="280" textAnchor="middle" className="fill-gray-900 dark:fill-white text-xs font-bold">SOMALIA</text>
                  {[
                    { name: 'Puntland', cx: 200, cy: 140, r: 8 },
                    { name: 'Galmudug', cx: 200, cy: 220, r: 6 },
                    { name: 'Hirshabelle', cx: 170, cy: 280, r: 5 },
                    { name: 'Benadir', cx: 230, cy: 320, r: 7 },
                    { name: 'South West', cx: 160, cy: 350, r: 5 },
                    { name: 'Jubaland', cx: 200, cy: 410, r: 6 },
                  ].map((region) => (
                    <g key={region.name}>
                      <circle cx={region.cx} cy={region.cy} r={region.r} className="fill-safetrack-500/30 stroke-safetrack-500" strokeWidth="1.5">
                        <animate attributeName="r" values={`${region.r};${region.r + 3};${region.r}`} dur="3s" repeatCount="indefinite" />
                      </circle>
                      <text x={region.cx + region.r + 8} y={region.cy + 3} className="fill-gray-600 dark:fill-surface-400 text-[9px] font-medium">{region.name}</text>
                    </g>
                  ))}
                </svg>
              </div>
            </FadeIn>
            <div>
              <StaggerChildren className="space-y-4">
                {regionData.map((region) => (
                  <StaggerItem key={region.name}>
                    <div className="p-4 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 transition-all duration-300">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{region.name}</h4>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          region.status === 'high' ? 'bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400' :
                          region.status === 'medium' ? 'bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                          'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {region.status.charAt(0).toUpperCase() + region.status.slice(1)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-surface-500">
                        <span>{region.cities} districts monitored</span>
                        <span>{region.incidents} incidents</span>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerChildren>
            </div>
          </div>
        </div>
      </section>

      {/* Access Severity Overview */}
      <section className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Access Severity"
              title="Five-Level Severity Framework"
              description="Clear, actionable severity ratings for every region, enabling informed operational decisions."
            />
          </FadeIn>
          <StaggerChildren className="grid md:grid-cols-5 gap-4">
            {severityLevels.map((level) => (
              <StaggerItem key={level.level}>
                <div className={`p-5 rounded-xl border ${level.bg} h-full`}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-3 h-3 rounded-full ${level.color}`} />
                    <span className={`text-lg font-bold ${level.text}`}>{level.level}</span>
                  </div>
                  <h4 className={`text-sm font-bold mb-1 ${level.text}`}>{level.name}</h4>
                  <p className="text-xs text-gray-600 dark:text-surface-400 leading-relaxed">{level.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Live Incident Timeline */}
      <section className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Live Incidents"
              title="Verified Incident Timeline"
              description="Real-time feed of verified security incidents across Somalia."
            />
          </FadeIn>
          <div className="max-w-3xl mx-auto relative">
            <div className="absolute left-6 top-0 bottom-0 w-px bg-gray-200 dark:bg-surface-700" />
            <StaggerChildren className="space-y-6">
              {[
                { time: '14:32', region: 'Mogadishu', type: 'Security Incident', severity: 'High', status: 'Verifying', sevColor: 'text-red-500', sevBg: 'bg-red-100 dark:bg-red-500/10 border-red-200 dark:border-red-500/20' },
                { time: '13:15', region: 'Kismayo', type: 'Movement Report', severity: 'Medium', status: 'Confirmed', sevColor: 'text-amber-500', sevBg: 'bg-amber-100 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20' },
                { time: '11:40', region: 'Baidoa', type: 'Area Assessment', severity: 'Low', status: 'Confirmed', sevColor: 'text-emerald-500', sevBg: 'bg-emerald-100 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' },
                { time: '09:20', region: 'Garowe', type: 'Security Advisory', severity: 'Moderate', status: 'Confirmed', sevColor: 'text-amber-500', sevBg: 'bg-amber-100 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20' },
                { time: '07:55', region: 'Beledweyne', type: 'Incident Report', severity: 'Critical', status: 'Verifying', sevColor: 'text-red-600', sevBg: 'bg-red-100 dark:bg-red-500/10 border-red-200 dark:border-red-500/20' },
              ].map((incident, i) => (
                <StaggerItem key={i}>
                  <div className="flex gap-6">
                    <div className="relative flex-shrink-0">
                      <div className={`w-3 h-3 rounded-full mt-1.5 ${incident.sevColor.replace('text', 'bg')} ring-4 ring-white dark:ring-surface-950`} />
                    </div>
                    <div className={`flex-1 p-4 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 ${incident.sevBg}`}>
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <span className="text-xs font-medium text-gray-500 dark:text-surface-500">{incident.time}</span>
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">{incident.region}</h4>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs font-medium ${incident.sevColor}`}>{incident.severity}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            incident.status === 'Confirmed' ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}>{incident.status}</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-surface-400">{incident.type}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerChildren>
          </div>
        </div>
      </section>

      {/* Reports */}
      <section className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Reports"
              title="Professional Intelligence Reports"
              description="Regular reporting cadences designed to keep your team informed at every operational level."
            />
          </FadeIn>
          <StaggerChildren className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { title: 'Daily Summary', desc: 'Key incidents and developments from the past 24 hours.', icon: FileText },
              { title: 'Weekly Brief', desc: 'Comprehensive weekly analysis of security trends and incidents.', icon: FileText },
              { title: 'Monthly Assessment', desc: 'In-depth monthly review with statistical analysis and forecasts.', icon: FileText },
              { title: 'Quarterly Review', desc: 'Strategic quarterly assessment with long-term trend analysis.', icon: FileText },
              { title: 'Annual Report', desc: 'Comprehensive annual security landscape analysis.', icon: FileText },
            ].map((report) => (
              <StaggerItem key={report.title}>
                <div className="p-5 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 hover:shadow-md transition-all duration-300 h-full">
                  <div className="p-2.5 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-lg w-fit mb-3">
                    <report.icon className="w-5 h-5 text-safetrack-500" />
                  </div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">{report.title}</h4>
                  <p className="text-xs text-gray-500 dark:text-surface-400 leading-relaxed">{report.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Pricing"
              title="Transparent Enterprise Pricing"
              description="Choose the plan that fits your organization's security monitoring needs."
            />
          </FadeIn>
          <StaggerChildren className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {pricingPlans.map((plan) => (
              <StaggerItem key={plan.name}>
                <PricingCard {...plan} />
              </StaggerItem>
            ))}
          </StaggerChildren>
          <FadeIn delay={0.3}>
            <div className="mt-12 max-w-3xl mx-auto">
              <h3 className="text-center text-sm font-semibold text-gray-900 dark:text-white mb-6">Frequently Asked Questions</h3>
              <FAQ items={faqItems.slice(0, 3)} />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Testimonials"
              title="Trusted by Security Professionals"
              description="Hear from the organizations that rely on SafeTrack daily."
            />
          </FadeIn>
          <StaggerChildren className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <StaggerItem key={i}>
                <div className="p-6 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 h-full flex flex-col">
                  <div className="flex gap-0.5 mb-4">
                    {[...Array(5)].map((_, s) => (
                      <Star key={s} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <blockquote className="text-sm text-gray-600 dark:text-surface-300 leading-relaxed mb-6 flex-1">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <div className="border-t border-gray-100 dark:border-surface-700 pt-4">
                    <div className="font-semibold text-sm text-gray-900 dark:text-white">{t.author}</div>
                    <div className="text-xs text-gray-500 dark:text-surface-400">{t.org}</div>
                    <div className="text-xs text-gray-400 dark:text-surface-500">{t.role}</div>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Statistics */}
      <section className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerChildren className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              { icon: Map, value: 6, suffix: '', label: 'Regions' },
              { icon: AlertTriangle, value: 1247, suffix: '', label: 'Incidents' },
              { icon: FileText, value: 892, suffix: '', label: 'Reports' },
              { icon: Users, value: 156, suffix: '+', label: 'Subscribers' },
              { icon: Bell, value: 3402, suffix: '', label: 'Alerts' },
              { icon: Activity, value: 24, suffix: '/7', label: 'Monitoring' },
            ].map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="text-center p-6">
                  <div className="p-3 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-xl w-fit mx-auto mb-3">
                    <stat.icon className="w-5 h-5 text-safetrack-500" />
                  </div>
                  <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                    <Counter end={stat.value} suffix={stat.suffix} />
                  </div>
                  <div className="text-xs text-gray-500 dark:text-surface-400 font-medium">{stat.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* Blog Preview */}
      <section id="blog" className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Intelligence Blog"
              title="Latest Security Analysis"
              description="Expert analysis and operational briefings from our intelligence team."
            >
              <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-safetrack-500 hover:text-safetrack-400 font-medium mt-4">
                View all articles <ArrowRight className="w-3 h-3" />
              </Link>
            </SectionHeader>
          </FadeIn>
          <StaggerChildren className="grid md:grid-cols-3 gap-6">
            {blogPosts.map((post) => (
              <StaggerItem key={post.title}>
                <Link to="/blog" className="block group">
                  <div className="p-6 rounded-xl bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 hover:border-safetrack-300 dark:hover:border-safetrack-500/30 hover:shadow-md transition-all duration-300 h-full">
                    <span className="text-xs font-medium text-safetrack-500 bg-safetrack-50 dark:bg-safetrack-500/10 px-2.5 py-1 rounded-full">
                      {post.category}
                    </span>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mt-3 mb-2 group-hover:text-safetrack-500 transition-colors leading-snug">
                      {post.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-surface-500 mt-4">
                      <span>{post.date}</span>
                      <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-surface-600" />
                      <span>{post.author}</span>
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 lg:py-28" id="faq">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="FAQ"
              title="Frequently Asked Questions"
              description="Common questions about SafeTrack and our services."
            />
          </FadeIn>
          <FAQ items={faqItems} />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-20 lg:py-28 bg-gray-50 dark:bg-surface-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <SectionHeader
              label="Contact"
              title="Get in Touch"
              description="Have questions about SafeTrack? Our team is ready to help."
            />
          </FadeIn>
          <div className="grid lg:grid-cols-2 gap-12 max-w-4xl mx-auto">
            <FadeIn>
              <div className="space-y-6">
                {[
                  { icon: MapPin, label: 'Location', value: 'Mogadishu, Somalia' },
                  { icon: Mail, label: 'Email', value: 'contact@safetrack.so', href: 'mailto:contact@safetrack.so' },
                  { icon: Phone, label: 'Phone', value: '+252 61 234 5678' },
                  { icon: Clock, label: 'Business Hours', value: 'Sunday – Thursday, 8:00 AM – 5:00 PM EAT' },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-4">
                    <div className="p-2.5 bg-safetrack-50 dark:bg-safetrack-500/10 rounded-lg">
                      <item.icon className="w-5 h-5 text-safetrack-500" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-500 dark:text-surface-500 uppercase tracking-wider mb-0.5">{item.label}</div>
                      {item.href ? (
                        <a href={item.href} className="text-sm text-gray-900 dark:text-white hover:text-safetrack-500 transition-colors">{item.value}</a>
                      ) : (
                        <div className="text-sm text-gray-900 dark:text-white">{item.value}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </FadeIn>
            <FadeIn delay={0.2}>
              {cfSuccess ? (
                <div className="bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700 rounded-xl p-8 text-center">
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-full w-fit mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Message Sent!</h3>
                  <p className="text-sm text-gray-500 dark:text-surface-400 mb-6">Thank you for reaching out. Our team will get back to you within 24 hours.</p>
                  <Button variant="secondary" onClick={() => setCfSuccess(false)}>Send Another Message</Button>
                </div>
              ) : (
                <form className="space-y-4" onSubmit={handleContactSubmit} noValidate>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Name *</label>
                      <input
                        value={cfName}
                        onChange={(e) => { setCfName(e.target.value); setCfErrors((p) => ({ ...p, name: '' })); }}
                        className={`input w-full dark:bg-surface-800 dark:border-surface-700 dark:text-white ${cfErrors.name ? 'border-red-500' : ''}`}
                        placeholder="Your name"
                      />
                      {cfErrors.name && <p className="text-xs text-red-500 mt-1">{cfErrors.name}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Organization *</label>
                      <input
                        value={cfOrg}
                        onChange={(e) => { setCfOrg(e.target.value); setCfErrors((p) => ({ ...p, org: '' })); }}
                        className={`input w-full dark:bg-surface-800 dark:border-surface-700 dark:text-white ${cfErrors.org ? 'border-red-500' : ''}`}
                        placeholder="Organization"
                      />
                      {cfErrors.org && <p className="text-xs text-red-500 mt-1">{cfErrors.org}</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Email *</label>
                      <input
                        type="email"
                        value={cfEmail}
                        onChange={(e) => { setCfEmail(e.target.value); setCfErrors((p) => ({ ...p, email: '' })); }}
                        className={`input w-full dark:bg-surface-800 dark:border-surface-700 dark:text-white ${cfErrors.email ? 'border-red-500' : ''}`}
                        placeholder="email@organization.so"
                      />
                      {cfErrors.email && <p className="text-xs text-red-500 mt-1">{cfErrors.email}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Phone</label>
                      <input
                        type="tel"
                        value={cfPhone}
                        onChange={(e) => setCfPhone(e.target.value)}
                        className="input w-full dark:bg-surface-800 dark:border-surface-700 dark:text-white"
                        placeholder="+252 XX XXX XXXX"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Subject</label>
                    <select
                      value={cfSubject}
                      onChange={(e) => setCfSubject(e.target.value)}
                      className="input w-full dark:bg-surface-800 dark:border-surface-700 dark:text-white"
                    >
                      <option>General Inquiry</option>
                      <option>Sales</option>
                      <option>Support</option>
                      <option>Partnership</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-surface-300 mb-1.5">Message *</label>
                    <textarea
                      value={cfMessage}
                      onChange={(e) => { setCfMessage(e.target.value); setCfErrors((p) => ({ ...p, message: '' })); }}
                      className={`input w-full h-32 resize-none dark:bg-surface-800 dark:border-surface-700 dark:text-white ${cfErrors.message ? 'border-red-500' : ''}`}
                      placeholder="How can we help you?"
                    />
                    {cfErrors.message && <p className="text-xs text-red-500 mt-1">{cfErrors.message}</p>}
                  </div>
                  {cfError && (
                    <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg text-red-600 dark:text-red-400 text-sm">{cfError}</div>
                  )}
                  <Button type="submit" isLoading={cfLoading} disabled={cfLoading} className="w-full">
                    {cfLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><Send className="w-4 h-4" /> Send Message</>}
                  </Button>
                </form>
              )}
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 lg:py-28 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-safetrack-600 via-safetrack-700 to-blue-800" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <FadeIn>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 tracking-tight">
              Ready to Protect Your Mission?
            </h2>
            <p className="text-lg text-safetrack-100 max-w-2xl mx-auto mb-8 leading-relaxed">
              Join the organizations that trust SafeTrack for their security intelligence needs in Somalia.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register">
                <Button size="lg" className="px-8 bg-white text-safetrack-700 hover:bg-gray-100 text-base">
                  Start Free Trial <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button size="lg" className="px-8 bg-transparent border-2 border-white/30 text-white hover:bg-white/10 text-base">
                  Contact Sales
                </Button>
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>

      <Footer />
    </div>
  );
}
