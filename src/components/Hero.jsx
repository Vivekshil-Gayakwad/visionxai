import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { 
  Eye, 
  ArrowRight, 
  BrainCircuit, 
  UserCheck, 
  Building2, 
  Stethoscope, 
  ChevronLeft, 
  ChevronRight,
  Quote,
  Activity,
  Sliders
} from 'lucide-react';

export function Hero({ setActiveSection, initialSlide = 0, onSlideChange }) {
  const { openAuthModal } = useAuth();
  const { t } = useLanguage();
  const [currentSlide, setCurrentSlide] = useState(initialSlide);

  // Sync slide when navbar tab changes (initialSlide prop changes)
  useEffect(() => {
    setCurrentSlide(initialSlide);
  }, [initialSlide]);

  // 3 Horizontal Sections:
  // 1. Home Section: Brief project info & quote in simple boxes
  // 2. 3-Tier Workflow: Real background image, concise workflow boxes with smooth transition
  // 3. How XAI Works: Real background image, concise explainable AI boxes (Grad-CAM, SHAP)
  const slides = [
    {
      id: 'home',
      tabLabel: t('heroSlide1Tab'),
      bgImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=2000&q=80',
      tag: t('heroSlide1Tag'),
      title: t('heroSlide1Title'),
      subtitle: t('heroSlide1Subtitle'),
      quote: t('heroQuote'),
      quoteAuthor: t('heroQuoteAuthor'),
      boxes: [
        {
          title: t('heroBox1Title'),
          desc: t('heroBox1Desc'),
          icon: Activity
        },
        {
          title: t('heroBox2Title'),
          desc: t('heroBox2Desc'),
          icon: UserCheck
        },
        {
          title: t('heroBox3Title'),
          desc: t('heroBox3Desc'),
          icon: BrainCircuit
        }
      ],
      primaryBtn: {
        text: t('exploreWorkflowBtn'),
        action: () => goToSlide(1)
      }
    },
    {
      id: 'workflow',
      tabLabel: t('heroSlide2Tab'),
      bgImage: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=2000&q=80',
      tag: t('heroSlide2Tag'),
      title: t('heroSlide2Title'),
      subtitle: t('heroSlide2Subtitle'),
      quote: null,
      boxes: [
        {
          tier: t('tier1'),
          role: t('heroTier1Role'),
          title: t('heroTier1Title'),
          desc: t('heroTier1Desc'),
          icon: UserCheck,
          btnText: t('heroTier1Btn'),
          portal: 'asha'
        },
        {
          tier: t('tier2'),
          role: t('heroTier2Role'),
          title: t('heroTier2Title'),
          desc: t('heroTier2Desc'),
          icon: Building2,
          btnText: t('heroTier2Btn'),
          portal: 'nurse'
        },
        {
          tier: t('tier3'),
          role: t('heroTier3Role'),
          title: t('heroTier3Title'),
          desc: t('heroTier3Desc'),
          icon: Stethoscope,
          btnText: t('heroTier3Btn'),
          portal: 'doctor'
        }
      ],
      primaryBtn: {
        text: t('howXaiBtn'),
        action: () => goToSlide(2)
      },
      secondaryBtn: {
        text: t('fullWorkflowBtn'),
        action: () => setActiveSection('workflow')
      }
    },
    {
      id: 'xai',
      tabLabel: t('heroSlide3Tab'),
      bgImage: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=2000&q=80',
      tag: t('heroSlide3Tag'),
      title: t('heroSlide3Title'),
      subtitle: t('heroSlide3Subtitle'),
      quote: null,
      boxes: [
        {
          title: t('heroXai1Title'),
          desc: t('heroXai1Desc'),
          icon: Eye,
          badge: t('heroXai1Badge')
        },
        {
          title: t('heroXai2Title'),
          desc: t('heroXai2Desc'),
          icon: Sliders,
          badge: t('heroXai2Badge')
        },
        {
          title: t('heroXai3Title'),
          desc: t('heroXai3Desc'),
          icon: BrainCircuit,
          badge: t('heroXai3Badge')
        }
      ],
      primaryBtn: {
        text: t('tryXaiVisualizerBtn'),
        action: () => setActiveSection('xai')
      },
      secondaryBtn: {
        text: t('backHomeOverviewBtn'),
        action: () => goToSlide(0)
      }
    }
  ];

  // Map slide index to section id for navbar sync
  const slideToSection = ['home', 'workflow', 'xai'];

  const goToSlide = (idx) => {
    setCurrentSlide(idx);
    if (onSlideChange) onSlideChange(slideToSection[idx]);
  };

  const handlePrev = () => {
    const next = currentSlide === 0 ? slides.length - 1 : currentSlide - 1;
    goToSlide(next);
  };

  const handleNext = () => {
    const next = currentSlide === slides.length - 1 ? 0 : currentSlide + 1;
    goToSlide(next);
  };

  // Keyboard Navigation: Left and Right Arrows
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const active = slides[currentSlide];

  return (
    <div className="relative min-h-[calc(100vh-5rem)] flex flex-col justify-between overflow-hidden select-none">
      
      {/* 3 Real Background Images - Vividly Visible with Natural Brightness */}
      {slides.map((s, idx) => (
        <div
          key={s.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            idx === currentSlide ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
          }`}
        >
          <img
            src={s.bgImage}
            alt={s.title}
            className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.08]"
          />
          {/* Subtle Ambient Vignette & Gradient - Preserves Full Image Visibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#052631]/85 via-[#052631]/50 to-[#052631]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#052631]/90 via-transparent to-[#052631]/40" />
        </div>
      ))}

      {/* LINELESS NAVIGATION ARROW: LEFT */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Previous Section"
        title="Previous Section"
        className="absolute left-0.5 sm:left-4 md:left-6 top-1/2 -translate-y-1/2 z-30 p-1 sm:p-2 text-[#FFD166] hover:text-white hover:scale-125 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none"
      >
        <ChevronLeft className="w-8 h-8 sm:w-14 sm:h-14 md:w-20 md:h-20 filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] stroke-[2.2]" />
      </button>

      {/* LINELESS NAVIGATION ARROW: RIGHT */}
      <button
        type="button"
        onClick={handleNext}
        aria-label="Next Section"
        title="Next Section"
        className="absolute right-0.5 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 z-30 p-1 sm:p-2 text-[#FFD166] hover:text-white hover:scale-125 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none"
      >
        <ChevronRight className="w-8 h-8 sm:w-14 sm:h-14 md:w-20 md:h-20 filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] stroke-[2.2]" />
      </button>

      {/* Slide Content Viewport */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-11 sm:px-16 md:px-24 lg:px-32 max-w-6xl mx-auto py-8 w-full">
        
        <div key={active.id} className="space-y-5 text-left animate-in fade-in duration-300">
          
          {/* Header Tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#073B4C]/85 border border-[#0F5E78] text-xs font-bold text-white shadow-lg backdrop-blur-md">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFD166] animate-pulse" />
            <span className="text-[#FFD166] uppercase tracking-wider">{active.tag}</span>
          </div>

          {/* Main Title & Subtitle */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white leading-tight filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              {active.title}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-[#CFE2E8] max-w-3xl leading-relaxed filter drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
              {active.subtitle}
            </p>
          </div>

          {/* Inspirational Quote Box (Shown in Home Section) */}
          {active.quote && (
            <div className="p-4 rounded-2xl bg-[#073B4C]/85 border border-[#0F5E78] backdrop-blur-md shadow-xl flex items-start gap-3 max-w-3xl">
              <Quote className="w-5 h-5 text-[#FFD166] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs sm:text-sm text-white italic leading-relaxed">
                  "{active.quote}"
                </p>
                <p className="text-[11px] text-[#FFD166] font-semibold mt-1">
                  — {active.quoteAuthor}
                </p>
              </div>
            </div>
          )}

          {/* Simple Information Boxes with Smooth Transition */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 max-w-5xl pt-1">
            {active.boxes.map((box, i) => {
              const BoxIcon = box.icon;
              return (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-[#073B4C]/85 border border-[#0F5E78] hover:border-[#FFD166]/70 transition-all duration-200 backdrop-blur-md shadow-xl space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-[#052631] border border-[#0F5E78] text-[#FFD166] flex items-center justify-center shrink-0">
                        <BoxIcon className="w-4 h-4" />
                      </div>
                      {box.tier && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#EF476F] text-white">
                          {box.tier}
                        </span>
                      )}
                      {box.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#052631] text-[#FFD166] border border-[#0F5E78]">
                          {box.badge}
                        </span>
                      )}
                    </div>
                    {box.role && (
                      <p className="text-[11px] font-bold text-[#FFD166] uppercase tracking-wider">
                        {box.role}
                      </p>
                    )}
                    <h3 className="text-sm font-bold text-white">
                      {box.title}
                    </h3>
                    <p className="text-xs text-[#CFE2E8] leading-relaxed">
                      {box.desc}
                    </p>
                  </div>

                  {box.btnText && (
                    <button
                      onClick={() => openAuthModal('login', box.portal)}
                      className="mt-2 w-full py-1.5 rounded-xl bg-[#052631] hover:bg-[#0A485C] border border-[#0F5E78] text-xs font-bold text-[#FFD166] hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{box.btnText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Navigation Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={active.primaryBtn.action}
              className="px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#FFD166] hover:bg-[#FFC338] text-[#073B4C] shadow-lg hover:shadow-xl transition-all flex items-center gap-2 transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>{active.primaryBtn.text}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {active.secondaryBtn && (
              <button
                onClick={active.secondaryBtn.action}
                className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#073B4C]/85 hover:bg-[#0A485C] border border-[#0F5E78] text-white shadow-md transition-all flex items-center gap-2 backdrop-blur-sm cursor-pointer"
              >
                <span>{active.secondaryBtn.text}</span>
              </button>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
