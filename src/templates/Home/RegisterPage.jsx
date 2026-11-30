import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
} from 'lucide-react';
import Footer from './components/Footer';
import {
  brand,
  contactDetails,
  events,
  forumBrochure,
  forumBrochureMontreal,
  forumBrochureQuebec,
} from '../../data/content';
import {
  brandFr,
  eventsFr,
  inquiryFr,
  calendarI18nFr,
  forumBrochureFr,
  forumBrochureMontrealFr,
  forumBrochureQuebecFr,
} from '../../data/contentFr';

const DEFAULT_OPTIONS_EN = [
  'Executive Coaching',
  'Leadership Workshops',
  'Keynotes & Forums',
  'Other',
];

function getBrochureForEvent(event) {
  if (!event) return forumBrochure;
  switch (event.brochureKey) {
    case 'ottawa-en':
      return forumBrochure;
    case 'ottawa-fr':
      return forumBrochureFr;
    case 'montreal-fr':
      return forumBrochureMontrealFr || forumBrochureMontreal;
    case 'quebec-fr':
      return forumBrochureQuebecFr || forumBrochureQuebec;
    default:
      return event.cohortLang === 'fr' ? forumBrochureFr : forumBrochure;
  }
}

function buildPrefillMessage(event, isFr) {
  if (!event) return '';
  const cityLabel = event.cityShort || event.city;
  if (isFr) {
    if (event.title.toLowerCase().startsWith('forum')) {
      return `Je souhaite m'inscrire au ${event.title} (${cityLabel} — ${event.dateDisplay}).`;
    }
    return `Je souhaite m'inscrire à l'événement : ${event.title} (${cityLabel} — ${event.dateDisplay}).`;
  }
  return `I would like to register for ${event.title} (${cityLabel} — ${event.dateDisplay}).`;
}

export default function RegisterPage({
  lang = 'en',
  onSetLang,
  initialSlug = null,
  onNavigateHome,
}) {
  const isFr = lang === 'fr';
  const currentBrand = isFr ? brandFr : brand;
  const currentEvents = isFr ? eventsFr : events;

  // Match initial event from URL slug or query param (?event=...)
  const resolveEventFromSlug = (slugToFind) => {
    if (!slugToFind) return currentEvents[0];
    const clean = String(slugToFind).toLowerCase().trim();
    const matched = currentEvents.find(
      (e) =>
        e.slug === clean ||
        String(e.id) === clean ||
        e.brochureKey === clean ||
        (clean === 'ottawa' && e.slug === 'ottawa-en')
    );
    return matched || currentEvents[0];
  };

  const [selectedEventId, setSelectedEventId] = useState(() => {
    const initialEv = resolveEventFromSlug(initialSlug);
    return initialEv ? initialEv.id : 2;
  });

  const selectedEvent =
    currentEvents.find((e) => e.id === selectedEventId) || currentEvents[0];

  const activeBrochure = getBrochureForEvent(selectedEvent);
  const slides = activeBrochure.slides || [];
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const touchStartX = useRef(null);

  // Sync URL slug if initialSlug changes via browser back/forward
  const [prevInitialSlug, setPrevInitialSlug] = useState(initialSlug);
  if (initialSlug !== prevInitialSlug) {
    setPrevInitialSlug(initialSlug);
    const ev = resolveEventFromSlug(initialSlug);
    if (ev && ev.id !== selectedEventId) {
      setSelectedEventId(ev.id);
      setActiveSlideIndex(0);
    }
  }

  // Form state (same exact structure & security measures as ConfidentialInquiry)
  const defaultRequestType = isFr ? 'Conférences et forums' : 'Keynotes & Forums';
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState(() => ({
    name: '',
    organization: '',
    email: '',
    phone: '',
    requestType: defaultRequestType,
    mandateText: buildPrefillMessage(selectedEvent, isFr),
  }));
  const [honeypot, setHoneypot] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const formLoadTime = useRef(0);
  const hasInteracted = useRef(true);

  useEffect(() => {
    formLoadTime.current = Date.now();
    window.scrollTo(0, 0);
  }, []);

  // Update form prefill when selected event or language changes
  const [prevEventAndLang, setPrevEventAndLang] = useState(`${selectedEventId}-${lang}`);
  const currentKey = `${selectedEventId}-${lang}`;
  if (currentKey !== prevEventAndLang) {
    setPrevEventAndLang(currentKey);
    const ev = currentEvents.find((e) => e.id === selectedEventId) || currentEvents[0];
    setFormData((prev) => ({
      ...prev,
      requestType: isFr ? 'Conférences et forums' : 'Keynotes & Forums',
      mandateText: buildPrefillMessage(ev, isFr),
    }));
    setSubmitted(false);
  }

  const handleSelectEvent = (event) => {
    setSelectedEventId(event.id);
    setActiveSlideIndex(0);
    if (typeof window !== 'undefined' && event.slug) {
      const nextUrl = `/register/${event.slug}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ slug: event.slug }, '', nextUrl);
      }
    }
  };

  // Dynamic SEO metadata & JSON-LD Event Structured Data
  useEffect(() => {
    if (typeof document === 'undefined' || !selectedEvent) return;

    const cityLabel = selectedEvent.cityShort || selectedEvent.city;
    const pageTitle = isFr
      ? `Inscription — ${selectedEvent.title} (${cityLabel}, ${selectedEvent.dateDisplay}) | Louis Dumas`
      : `Register — ${selectedEvent.title} (${cityLabel}, ${selectedEvent.dateDisplay}) | Louis Dumas`;

    document.title = pageTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `${selectedEvent.summary} ${selectedEvent.description}`
      );
    }

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl && selectedEvent.slug) {
      canonicalEl.setAttribute(
        'href',
        `https://www.louisdumas.com/register/${selectedEvent.slug}`
      );
    }

    // Inject JSON-LD Event Schema for Google Search
    let scriptEl = document.getElementById('ld-event-schema');
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'ld-event-schema';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    const schemaData = {
      '@context': 'https://schema.org',
      '@type': 'EducationEvent',
      name: `${selectedEvent.title} — ${cityLabel}`,
      description: selectedEvent.description,
      startDate: selectedEvent.date.toISOString().split('T')[0],
      endDate: (selectedEvent.endDate || selectedEvent.date).toISOString().split('T')[0],
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: selectedEvent.venue || cityLabel,
        address: {
          '@type': 'PostalAddress',
          addressLocality: cityLabel,
          addressCountry: 'CA',
        },
      },
      organizer: {
        '@type': 'Person',
        name: 'Louis Dumas',
        jobTitle: isFr
          ? 'Ancien ambassadeur du Canada'
          : 'Former Canadian Ambassador',
        url: 'https://www.louisdumas.com',
      },
      url: `https://www.louisdumas.com/register/${selectedEvent.slug || ''}`,
    };

    scriptEl.textContent = JSON.stringify(schemaData);

    return () => {
      document.title =
        'Louis Dumas | Ethics & Leadership — Former Canadian Ambassador';
    };
  }, [selectedEvent, isFr]);

  // Keyboard navigation for poster carousel
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        setActiveSlideIndex((prev) => (prev + 1) % slides.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length]);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (
      touchStartX.current === null ||
      !e.changedTouches ||
      e.changedTouches.length === 0
    ) {
      return;
    }
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 40) {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    } else if (diff < -40) {
      setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markInteraction = () => {
    if (!hasInteracted.current) {
      hasInteracted.current = true;
    }
  };

  const handleChange = (e) => {
    markInteraction();
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.name ||
      !formData.email ||
      !formData.requestType ||
      !formData.mandateText?.trim()
    ) {
      return;
    }
    setIsSubmitting(true);
    try {
      await fetch('/contact.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          company_website: honeypot,
          elapsed_ms: formLoadTime.current ? Date.now() - formLoadTime.current : 0,
          has_interaction: hasInteracted.current,
        }),
      });
    } catch (err) {
      console.warn('Form submission note:', err);
    } finally {
      setIsSubmitting(false);
      setSubmitted(true);
    }
  };

  const i18nForm = isFr
    ? inquiryFr
    : {
        requestOptions: DEFAULT_OPTIONS_EN,
        labels: {
          fullName: 'Full Name *',
          organization: 'Organisation / Title',
          email: 'Email Address *',
          phone: 'Phone Number (Optional)',
          requestType: 'Type of Request *',
          selectRequestType: 'Select Type of Request *',
          details: 'Brief Details or Context *',
          submitButton: 'Submit',
          receivedTitle: 'Sent',
          receivedMessage: (name) => `Thank you, ${name}.`,
          sendAnother: 'Send another message →',
        },
      };

  const downloadPdfLabel = isFr
    ? calendarI18nFr.downloadPdf
    : 'Download the PDF';

  return (
    <div className="font-sans antialiased text-[#343434] bg-[#FBFAF5] selection:bg-[#9D2933] selection:text-[#FBFAF5] min-h-screen flex flex-col">
      {/* Top Diplomatic Header Bar */}
      <header className="sticky top-0 z-50 bg-[#0C1B26]/95 backdrop-blur-md text-[#FBFAF5] py-4 px-6 md:px-16 border-b border-[#B48B44]/25">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              if (onNavigateHome) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="flex items-center space-x-3 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center font-serif text-sm tracking-widest border border-[#B48B44] text-[#FBFAF5] transition-colors duration-300 group-hover:bg-[#B48B44] group-hover:text-[#0C1B26]">
              {currentBrand.monogram}
            </div>
            <div className="flex flex-col">
              <span className="font-serif tracking-[0.2em] text-sm uppercase text-[#FBFAF5]">
                {currentBrand.name}
              </span>
              <span className="text-[0.58rem] tracking-[0.22em] uppercase text-[#B48B44] font-sans">
                {currentBrand.eyebrow}
              </span>
            </div>
          </a>

          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href="/#events"
              onClick={(e) => {
                if (onNavigateHome) {
                  e.preventDefault();
                  onNavigateHome('#events');
                }
              }}
              className="text-xs uppercase tracking-widest text-[#FBFAF5]/80 hover:text-[#B48B44] transition-colors"
            >
              {isFr ? '← Retour aux événements' : '← Back to Events'}
            </a>

            <div
              className="flex items-center text-xs tracking-widest uppercase border-l border-[#FBFAF5]/20 pl-4 sm:pl-6 space-x-2"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => onSetLang && onSetLang('en')}
                className={`cursor-pointer transition-colors duration-300 ${
                  lang === 'en'
                    ? 'text-[#B48B44] font-semibold'
                    : 'text-[#FBFAF5]/50 hover:text-[#FBFAF5]'
                }`}
              >
                EN
              </button>
              <span className="text-[#FBFAF5]/25">|</span>
              <button
                type="button"
                onClick={() => onSetLang && onSetLang('fr')}
                className={`cursor-pointer transition-colors duration-300 ${
                  lang === 'fr'
                    ? 'text-[#B48B44] font-semibold'
                    : 'text-[#FBFAF5]/50 hover:text-[#FBFAF5]'
                }`}
              >
                FR
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Deep Navy Forum Showcase & Poster Carousel Section */}
      <section className="bg-[#0C1B26] text-[#FBFAF5] pt-12 pb-16 px-6 md:px-16 border-b border-[#B48B44]/30">
        <div className="max-w-6xl mx-auto">
          {/* Page Kicker & Selectable Cohort Tabs (Ordered by Date) */}
          <div className="mb-10">
            <div className="text-[0.7rem] md:text-xs tracking-[0.35em] uppercase font-sans font-medium text-[#B48B44] mb-3">
              {isFr
                ? 'Inscription aux forums — Sélectionner une cohorte'
                : 'Forum Registration — Select a Cohort'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
              {currentEvents.map((ev) => {
                const isSelected = ev.id === selectedEvent.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev)}
                    className={`text-left p-4 rounded-sm border transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F2231] border-[#B48B44] shadow-[0_10px_30px_rgba(0,0,0,0.4)]'
                        : 'bg-[#0A1620]/60 border-[#FBFAF5]/15 hover:border-[#B48B44]/60 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="text-[0.65rem] tracking-widest uppercase text-[#B48B44] font-mono mb-1">
                      {ev.dateDisplay}
                    </div>
                    <div className="text-sm font-serif text-[#FBFAF5] leading-snug mb-1">
                      {ev.cityShort || ev.city}
                    </div>
                    <div className="text-[0.65rem] uppercase tracking-wider text-[#FBFAF5]/65">
                      {ev.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Event Details + Poster Carousel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pt-6 border-t border-[#FBFAF5]/10">
            {/* Left Column: Poster Carousel + Download PDF Function */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[440px] bg-gradient-to-b from-[#0F2231] to-[#0A1620] border border-[#B48B44]/40 rounded-sm shadow-[0_25px_60px_rgba(0,0,0,0.65)] overflow-hidden">
                {/* Carousel Top Action Bar: Download PDF */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#FBFAF5]/10 bg-[#0A1620]/95">
                  <span className="text-[0.65rem] font-mono uppercase tracking-widest text-[#FBFAF5]/60">
                    {activeSlideIndex + 1} / {slides.length}
                  </span>
                  <a
                    href={activeBrochure.pdfUrl}
                    download={activeBrochure.pdfFileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm border border-[#FBFAF5]/25 hover:border-[#B48B44] text-[0.68rem] uppercase tracking-widest text-[#B48B44] hover:text-[#FBFAF5] transition-colors"
                  >
                    <span>{downloadPdfLabel}</span>
                  </a>
                </div>

                {/* Fixed-Size Poster View with Sideways Navigation Buttons */}
                <div
                  className="relative bg-[#071018] p-3 sm:p-4 flex items-center justify-center select-none"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlideIndex(
                        (prev) => (prev - 1 + slides.length) % slides.length
                      )
                    }
                    className="absolute left-2 sm:left-3 z-10 w-10 h-10 rounded-full bg-[#0C1B26]/90 hover:bg-[#B48B44] text-[#FBFAF5] hover:text-[#0C1B26] border border-[#FBFAF5]/30 hover:border-[#B48B44] flex items-center justify-center transition-all cursor-pointer shadow-xl"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <div className="relative w-full aspect-[1080/1350] rounded-sm overflow-hidden border border-[#B48B44]/30 bg-[#18070B]">
                    {slides.map((slide, idx) => (
                      <img
                        key={slide.imageUrl}
                        src={slide.imageUrl}
                        alt={`${selectedEvent.title} — ${idx + 1}`}
                        className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                          activeSlideIndex === idx
                            ? 'opacity-100 z-[2]'
                            : 'opacity-0 z-[1] pointer-events-none'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlideIndex((prev) => (prev + 1) % slides.length)
                    }
                    className="absolute right-2 sm:right-3 z-10 w-10 h-10 rounded-full bg-[#0C1B26]/90 hover:bg-[#B48B44] text-[#FBFAF5] hover:text-[#0C1B26] border border-[#FBFAF5]/30 hover:border-[#B48B44] flex items-center justify-center transition-all cursor-pointer shadow-xl"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Event Framing & Specific Registration Form */}
            <div className="lg:col-span-7 space-y-8">
              {/* Selected Event Framing (Same standard as Executive Calendar) */}
              <div className="border-b border-[#FBFAF5]/15 pb-7">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="text-sm tracking-widest text-[#B48B44] uppercase">
                    {selectedEvent.dateDisplay} — {selectedEvent.city}
                  </div>
                  <span className="text-xs uppercase tracking-widest border border-[#FBFAF5]/20 px-3 py-1 rounded-sm text-[#FBFAF5]/80">
                    {selectedEvent.type}
                  </span>
                </div>

                <h1 className="text-3xl md:text-4xl font-serif text-[#FBFAF5] mb-3 leading-tight">
                  {selectedEvent.title}
                </h1>

                <p className="text-base font-light text-[#FBFAF5]/75 leading-relaxed mb-3">
                  {selectedEvent.summary}
                </p>

                <p className="text-sm md:text-base font-light text-[#FBFAF5]/85 leading-relaxed">
                  {selectedEvent.description}
                </p>
              </div>

              {/* Dedicated Registration Form Box (Ivory Parchment Standard matching ConfidentialInquiry) */}
              <div className="bg-[#FBFAF5] text-[#343434] p-7 sm:p-10 rounded-sm shadow-[0_20px_50px_rgba(0,0,0,0.45)] border border-[#B48B44]/35">
                {submitted ? (
                  <div className="bg-[#165E83]/5 border border-[#165E83]/20 p-8 rounded-sm text-left space-y-4">
                    <div className="flex items-center gap-3 text-[#165E83]">
                      <CheckCircle2 className="w-6 h-6 text-[#B48B44]" />
                      <h3 className="font-serif text-2xl">
                        {i18nForm.labels.receivedTitle}
                      </h3>
                    </div>
                    <p className="text-sm text-[#343434]/80 leading-relaxed font-sans">
                      {i18nForm.labels.receivedMessage(formData.name)}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setFormData({
                          name: '',
                          organization: '',
                          email: '',
                          phone: '',
                          requestType: defaultRequestType,
                          mandateText: buildPrefillMessage(selectedEvent, isFr),
                        });
                        setHoneypot('');
                        formLoadTime.current = Date.now();
                      }}
                      className="mt-4 text-xs font-sans uppercase tracking-widest text-[#9D2933] hover:text-[#165E83] transition-colors cursor-pointer"
                    >
                      {i18nForm.labels.sendAnother}
                    </button>
                  </div>
                ) : (
                  <form
                    action={`mailto:${contactDetails.email}`}
                    method="POST"
                    encType="text/plain"
                    onSubmit={handleSubmit}
                    onMouseMove={markInteraction}
                    onKeyDown={markInteraction}
                    onTouchStart={markInteraction}
                    onFocus={markInteraction}
                    className="space-y-8 font-sans"
                  >
                    {/* Invisible honeypot field for machine detection */}
                    <div
                      style={{
                        position: 'absolute',
                        left: '-9999px',
                        opacity: 0,
                        height: 0,
                        width: 0,
                        overflow: 'hidden',
                        pointerEvents: 'none',
                      }}
                      aria-hidden="true"
                      tabIndex={-1}
                    >
                      <label htmlFor="reg-company_website">Website</label>
                      <input
                        type="text"
                        id="reg-company_website"
                        name="company_website"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    <div className="flex flex-col md:flex-row gap-8">
                      <div className="relative flex-grow">
                        <input
                          type="text"
                          id="reg-name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          required
                          className="w-full bg-transparent border-b border-[#343434]/20 py-3 text-[#343434] placeholder-transparent peer focus:outline-none focus:border-[#9D2933] transition-colors font-sans"
                          placeholder="Name"
                        />
                        <label
                          htmlFor="reg-name"
                          className="absolute left-0 -top-3.5 text-xs text-[#165E83] tracking-widest uppercase transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#343434]/40 peer-placeholder-shown:top-3 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-[#9D2933] font-sans"
                        >
                          {i18nForm.labels.fullName}
                        </label>
                      </div>
                      <div className="relative flex-grow">
                        <input
                          type="text"
                          id="reg-organization"
                          name="organization"
                          value={formData.organization}
                          onChange={handleChange}
                          className="w-full bg-transparent border-b border-[#343434]/20 py-3 text-[#343434] placeholder-transparent peer focus:outline-none focus:border-[#9D2933] transition-colors font-sans"
                          placeholder="Organisation"
                        />
                        <label
                          htmlFor="reg-organization"
                          className="absolute left-0 -top-3.5 text-xs text-[#165E83] tracking-widest uppercase transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#343434]/40 peer-placeholder-shown:top-3 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-[#9D2933] font-sans"
                        >
                          {i18nForm.labels.organization}
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row gap-8">
                      <div className="relative flex-grow">
                        <input
                          type="email"
                          id="reg-email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          className="w-full bg-transparent border-b border-[#343434]/20 py-3 text-[#343434] placeholder-transparent peer focus:outline-none focus:border-[#9D2933] transition-colors font-sans"
                          placeholder="Email"
                        />
                        <label
                          htmlFor="reg-email"
                          className="absolute left-0 -top-3.5 text-xs text-[#165E83] tracking-widest uppercase transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#343434]/40 peer-placeholder-shown:top-3 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-[#9D2933] font-sans"
                        >
                          {i18nForm.labels.email}
                        </label>
                      </div>
                      <div className="relative flex-grow">
                        <input
                          type="tel"
                          id="reg-phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          className="w-full bg-transparent border-b border-[#343434]/20 py-3 text-[#343434] placeholder-transparent peer focus:outline-none focus:border-[#9D2933] transition-colors font-sans"
                          placeholder="Phone"
                        />
                        <label
                          htmlFor="reg-phone"
                          className="absolute left-0 -top-3.5 text-xs text-[#165E83] tracking-widest uppercase transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#343434]/40 peer-placeholder-shown:top-3 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-[#9D2933] font-sans"
                        >
                          {i18nForm.labels.phone}
                        </label>
                      </div>
                    </div>

                    <div className="relative" ref={dropdownRef}>
                      <label
                        htmlFor="reg-requestType"
                        className="block text-xs text-[#343434]/50 tracking-widest uppercase mb-1 font-sans"
                      >
                        {i18nForm.labels.requestType}
                      </label>
                      <button
                        id="reg-requestType"
                        type="button"
                        onClick={() => setIsDropdownOpen((prev) => !prev)}
                        className="w-full bg-transparent border-b border-[#343434]/20 py-2.5 flex items-center justify-between text-left focus:outline-none focus:border-[#9D2933] transition-colors cursor-pointer font-sans text-base"
                        aria-haspopup="listbox"
                        aria-expanded={isDropdownOpen}
                      >
                        <span
                          className={
                            formData.requestType ? 'text-[#343434]' : 'text-[#343434]/40'
                          }
                        >
                          {formData.requestType || i18nForm.labels.selectRequestType}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#343434]/40 transition-transform duration-300 ${
                            isDropdownOpen ? 'rotate-180 text-[#9D2933]' : ''
                          }`}
                        />
                      </button>
                      <input
                        type="hidden"
                        name="requestType"
                        value={formData.requestType}
                        required
                      />

                      {isDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-[#FBFAF5] border border-[#343434]/15 shadow-xl z-50 py-1 font-sans">
                          {i18nForm.requestOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, requestType: opt }));
                                setIsDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 text-sm font-sans transition-colors cursor-pointer flex items-center justify-between ${
                                formData.requestType === opt
                                  ? 'bg-[#165E83]/10 text-[#165E83] font-medium'
                                  : 'text-[#343434] hover:bg-[#343434]/5'
                              }`}
                            >
                              <span>{opt}</span>
                              {formData.requestType === opt && (
                                <Check className="w-4 h-4 text-[#165E83]" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="relative mt-6">
                      <textarea
                        id="reg-mandate_text"
                        name="mandateText"
                        rows="3"
                        value={formData.mandateText}
                        onChange={handleChange}
                        required
                        className="w-full bg-transparent border-b border-[#343434]/20 py-3 text-[#343434] placeholder-transparent peer focus:outline-none focus:border-[#9D2933] transition-colors resize-none font-sans"
                        placeholder="Brief Details or Context"
                      />
                      <label
                        htmlFor="reg-mandate_text"
                        className="absolute left-0 -top-3.5 text-xs text-[#165E83] tracking-widest uppercase transition-all peer-placeholder-shown:text-sm peer-placeholder-shown:text-[#343434]/40 peer-placeholder-shown:top-3 peer-focus:-top-3.5 peer-focus:text-xs peer-focus:text-[#9D2933] font-sans"
                      >
                        {i18nForm.labels.details}
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="group flex items-center justify-center gap-4 border border-[#165E83] text-[#165E83] bg-transparent hover:bg-[#165E83] hover:text-[#FBFAF5] px-8 py-4 text-xs font-sans tracking-widest uppercase transition-all duration-500 w-full md:w-auto rounded-none cursor-pointer font-medium disabled:opacity-50"
                    >
                      {isSubmitting
                        ? isFr
                          ? 'Transmission en cours...'
                          : 'Sending...'
                        : i18nForm.labels.submitButton}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-auto">
        <Footer lang={lang} />
      </div>
    </div>
  );
}
