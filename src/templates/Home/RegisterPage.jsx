import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
} from 'lucide-react';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import {
  contactDetails,
  events,
  forumBrochure,
  forumBrochureMontreal,
  forumBrochureQuebec,
  forumBrochureToronto,
} from '../../data/content';
import {
  eventsFr,
  inquiryFr,
  calendarI18nFr,
  forumBrochureFr,
  forumBrochureMontrealFr,
  forumBrochureQuebecFr,
  forumBrochureTorontoFr,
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
    case 'toronto-en':
      return forumBrochureToronto || forumBrochureTorontoFr;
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
    const actionPrefix = selectedEvent.externalRegisterUrl
      ? isFr
        ? "Manifestation d'intérêt"
        : 'Expression of Interest'
      : isFr
        ? 'Inscription'
        : 'Register';
    const pageTitle = `${actionPrefix} — ${selectedEvent.title} (${cityLabel}, ${selectedEvent.dateDisplay}) | Louis Dumas`;

    document.title = pageTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `${selectedEvent.summary} ${selectedEvent.description.replace(/\n+/g, ' ')}`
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
      description: selectedEvent.description.replace(/\n+/g, ' '),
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
      organizer: selectedEvent.hostedBy
        ? [
            {
              '@type': 'Organization',
              name: selectedEvent.hostedBy,
              url: 'https://www.nextpatternintel.com',
            },
            {
              '@type': 'Person',
              name: 'Louis Dumas',
              jobTitle: isFr
                ? 'Ancien ambassadeur du Canada'
                : 'Former Canadian Ambassador',
              url: 'https://www.louisdumas.com',
            },
          ]
        : {
            '@type': 'Person',
            name: 'Louis Dumas',
            jobTitle: isFr
              ? 'Ancien ambassadeur du Canada'
              : 'Former Canadian Ambassador',
            url: 'https://www.louisdumas.com',
          },
      url:
        selectedEvent.externalRegisterUrl ||
        `https://www.louisdumas.com/register/${selectedEvent.slug || ''}`,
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
      {/* Identical Header to Main Site */}
      <Navigation
        lang={lang}
        onSetLang={onSetLang}
        alwaysVisible
        onNavigateLink={onNavigateHome}
      />

      {/* Light Ivory/White Forum Showcase, Poster Carousel & Registration Section */}
      <section className="bg-[#FBFAF5] text-[#343434] pt-28 sm:pt-32 pb-20 px-6 md:px-16 border-b border-[#343434]/10 flex-1">
        <div className="max-w-6xl mx-auto">
          {/* Page Kicker & Selectable Cohort Tabs (Ordered by Date) */}
          <div className="mb-10">
            <div className="text-[0.7rem] md:text-xs tracking-[0.35em] uppercase font-sans font-medium text-[#9D2933] mb-3">
              {isFr
                ? 'Inscription aux forums — Sélectionner une cohorte'
                : 'Forum Registration — Select a Cohort'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
              {currentEvents.map((ev) => {
                const isSelected = ev.id === selectedEvent.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev)}
                    className={`text-left p-4 rounded-sm border transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#165E83] shadow-[0_8px_24px_rgba(22,94,131,0.12)]'
                        : 'bg-white/60 border-[#343434]/15 hover:border-[#165E83]/50 hover:bg-white opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="text-[0.65rem] tracking-widest uppercase text-[#9D2933] font-mono mb-1">
                      {ev.dateDisplay}
                    </div>
                    <div className="text-sm font-serif text-[#165E83] font-medium leading-snug mb-1">
                      {ev.cityShort || ev.city}
                    </div>
                    <div className="text-[0.65rem] uppercase tracking-wider text-[#343434]/65">
                      {ev.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Event Details + Poster Carousel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pt-8 border-t border-[#343434]/10">
            {/* Left Column: Poster Carousel + Download PDF Function */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[440px] bg-white border border-[#343434]/15 rounded-sm shadow-[0_16px_40px_rgba(0,0,0,0.08)] overflow-hidden">
                {/* Carousel Top Action Bar: Download PDF */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#343434]/10 bg-[#FBFAF5]">
                  <span className="text-[0.65rem] font-mono uppercase tracking-widest text-[#343434]/60">
                    {activeSlideIndex + 1} / {slides.length}
                  </span>
                  <a
                    href={activeBrochure.pdfUrl}
                    download={activeBrochure.pdfFileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm border border-[#165E83] text-[#165E83] hover:bg-[#165E83] hover:text-[#FBFAF5] text-[0.68rem] uppercase tracking-widest transition-colors font-medium"
                  >
                    <span>{downloadPdfLabel}</span>
                  </a>
                </div>

                {/* Fixed-Size Poster View with Sideways Navigation Buttons */}
                <div
                  className="relative bg-[#F3F1E8] p-3 sm:p-4 flex items-center justify-center select-none"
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
                    className="absolute left-2 sm:left-3 z-10 w-10 h-10 rounded-full bg-[#FBFAF5]/95 hover:bg-[#165E83] text-[#343434] hover:text-[#FBFAF5] border border-[#343434]/20 hover:border-[#165E83] flex items-center justify-center transition-all cursor-pointer shadow-md"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <div
                    className="relative w-full aspect-[1080/1350] rounded-sm overflow-hidden border border-[#343434]/15 shadow-sm"
                    style={{ backgroundColor: activeBrochure.bgColor || '#18070B' }}
                  >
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
                    className="absolute right-2 sm:right-3 z-10 w-10 h-10 rounded-full bg-[#FBFAF5]/95 hover:bg-[#165E83] text-[#343434] hover:text-[#FBFAF5] border border-[#343434]/20 hover:border-[#165E83] flex items-center justify-center transition-all cursor-pointer shadow-md"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Event Framing & Specific Registration / Expression of Interest */}
            <div className="lg:col-span-7 space-y-8">
              {/* Selected Event Framing */}
              <div className="border-b border-[#343434]/10 pb-7">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="text-sm tracking-widest text-[#9D2933] uppercase font-medium">
                    {selectedEvent.dateDisplay} — {selectedEvent.city}
                  </div>
                  <span className="text-xs uppercase tracking-widest border border-[#343434]/20 px-3 py-1 rounded-sm text-[#343434]/80">
                    {selectedEvent.type}
                  </span>
                </div>

                <h1 className="text-3xl md:text-4xl font-serif text-[#165E83] mb-3 leading-tight">
                  {selectedEvent.title}
                </h1>

                <p className="text-base font-light text-[#343434]/75 leading-relaxed mb-4">
                  {selectedEvent.summary}
                </p>

                <div className="text-sm md:text-base font-light text-[#343434]/85 leading-relaxed space-y-3">
                  {String(selectedEvent.description || '')
                    .split('\n\n')
                    .map((paragraph, pIdx) => (
                      <p key={pIdx}>{paragraph}</p>
                    ))}
                </div>
              </div>

              {/* External Partner Expression of Interest (Toronto — Next Pattern Intel) OR Direct Louis Dumas Form */}
              <div className="pt-2">
                {selectedEvent.externalRegisterUrl ? (
                  <div className="bg-white border border-[#343434]/15 border-l-2 border-l-[#9D2933] p-7 sm:p-8 rounded-sm shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-6">
                    <div>
                      <div className="text-[0.68rem] tracking-[0.28em] uppercase font-mono text-[#9D2933] mb-2">
                        {isFr ? "Manifestation d'intérêt" : 'Expression of Interest'}
                      </div>
                      <h2 className="text-2xl font-serif text-[#165E83] mb-2">
                        {isFr
                          ? 'Inscriptions gérées par Next Pattern Intel'
                          : 'Hosted & Managed by Next Pattern Intel'}
                      </h2>
                      <p className="text-sm font-light text-[#343434]/80 leading-relaxed">
                        {isFr
                          ? "Ce forum d'une journée à Toronto est coanimé par Next Pattern Intel et Louis Dumas. Les manifestations d'intérêt et demandes de place se font directement sur le site de Next Pattern Intel. Aucun paiement n'est exigé à l'avance — chaque demande est examinée et suivie d'un entretien confidentiel de 15 minutes."
                          : 'This one-day forum in Toronto is co-hosted by Next Pattern Intel and Louis Dumas. Expressions of interest and seat requests are submitted directly through Next Pattern Intel. Nothing is paid upfront — every inquiry is reviewed and followed by a confidential 15-minute introductory call.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#343434]/10 text-xs font-sans">
                      {selectedEvent.venue && (
                        <div>
                          <div className="text-[0.62rem] font-mono uppercase tracking-widest text-[#343434]/50 mb-1">
                            {isFr ? 'Lieu' : 'Venue'}
                          </div>
                          <div className="text-[#343434] font-medium">
                            {selectedEvent.venue}
                          </div>
                        </div>
                      )}
                      {selectedEvent.time && (
                        <div>
                          <div className="text-[0.62rem] font-mono uppercase tracking-widest text-[#343434]/50 mb-1">
                            {isFr ? 'Horaire' : 'Time'}
                          </div>
                          <div className="text-[#343434] font-medium">
                            {selectedEvent.time}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="text-[0.62rem] font-mono uppercase tracking-widest text-[#343434]/50 mb-1">
                          {isFr ? 'Places' : 'Seats'}
                        </div>
                        <div className="text-[#343434] font-medium">
                          {isFr ? '8 places (sept pairs et trois hôtes)' : '8 seats (seven peers and three hosts)'}
                        </div>
                      </div>
                      {selectedEvent.fee && (
                        <div>
                          <div className="text-[0.62rem] font-mono uppercase tracking-widest text-[#343434]/50 mb-1">
                            {isFr ? 'Tarif & Clôture' : 'Fee & Applications'}
                          </div>
                          <div className="text-[#343434] font-medium">
                            {selectedEvent.fee}
                            {selectedEvent.applicationsClose
                              ? ` · ${isFr ? 'Clôture :' : 'Closes'} ${selectedEvent.applicationsClose}`
                              : ''}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <a
                        href={selectedEvent.externalRegisterUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center justify-center gap-3 border border-[#165E83] bg-[#165E83] text-[#FBFAF5] hover:bg-transparent hover:text-[#165E83] px-8 py-4 text-xs font-sans tracking-widest uppercase transition-all duration-300 w-full sm:w-auto font-medium"
                      >
                        <span>
                          {selectedEvent.ctaFullLabel ||
                            (isFr ? 'Manifester votre intérêt' : 'Express Your Interest')}
                        </span>
                        <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                      </a>

                      {selectedEvent.externalInfoUrl && (
                        <a
                          href={selectedEvent.externalInfoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 border border-[#343434]/25 text-[#343434]/85 hover:border-[#165E83] hover:text-[#165E83] px-6 py-4 text-xs font-sans tracking-widest uppercase transition-all duration-300 w-full sm:w-auto"
                        >
                          <span>{isFr ? 'En savoir plus' : 'Learn More'}</span>
                        </a>
                      )}

                      <a
                        href="/#events"
                        onClick={(e) => {
                          if (onNavigateHome) {
                            e.preventDefault();
                            onNavigateHome('#events');
                          }
                        }}
                        className="inline-flex items-center justify-center gap-2 text-[#343434]/75 hover:text-[#9D2933] px-2 py-2 text-xs font-sans tracking-widest uppercase transition-colors duration-300 cursor-pointer"
                      >
                        <span>{isFr ? '← Retour aux événements' : '← Back to Events'}</span>
                      </a>
                    </div>
                  </div>
                ) : submitted ? (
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

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="group flex items-center justify-center gap-4 border border-[#165E83] text-[#165E83] bg-transparent hover:bg-[#165E83] hover:text-[#FBFAF5] px-8 py-4 text-xs font-sans tracking-widest uppercase transition-all duration-500 w-full sm:w-auto rounded-none cursor-pointer font-medium disabled:opacity-50"
                      >
                        {isSubmitting
                          ? isFr
                            ? 'Transmission en cours...'
                            : 'Sending...'
                          : i18nForm.labels.submitButton}
                      </button>

                      <a
                        href="/#events"
                        onClick={(e) => {
                          if (onNavigateHome) {
                            e.preventDefault();
                            onNavigateHome('#events');
                          }
                        }}
                        className="inline-flex items-center justify-center gap-2 border border-[#343434]/25 text-[#343434]/80 hover:border-[#9D2933] hover:text-[#9D2933] px-6 py-4 text-xs font-sans tracking-widest uppercase transition-all duration-300 w-full sm:w-auto cursor-pointer"
                      >
                        <span>
                          {isFr ? '← Retour aux événements' : '← Back to Events'}
                        </span>
                      </a>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Back Button */}
          <div className="mt-14 pt-8 border-t border-[#343434]/10 flex justify-start">
            <a
              href="/#events"
              onClick={(e) => {
                if (onNavigateHome) {
                  e.preventDefault();
                  onNavigateHome('#events');
                }
              }}
              className="inline-flex items-center gap-2 text-xs font-sans uppercase tracking-widest text-[#165E83] hover:text-[#9D2933] transition-colors duration-300 cursor-pointer"
            >
              <span>
                {isFr ? '← Retour au site principal' : '← Back to Main Site'}
              </span>
            </a>
          </div>
        </div>
      </section>

      <div className="mt-auto">
        <Footer lang={lang} />
      </div>
    </div>
  );
}
