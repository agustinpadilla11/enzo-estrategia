
import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ContentType, ChatMessage, ContentIdea, StorySequence } from './types';
import { generateContentIdeas, generateStorySequence } from './services/geminiService';

const INITIAL_MSG = "¡Hola! Soy Enzo, tu estratega personal. Antes de empezar a romperla en redes, necesito conocerte un poco mejor para que mis ideas sean tiros certeros. 🎯";

const App: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedProfile = localStorage.getItem('enzo_profile');
    if (savedProfile) {
      setProfile(JSON.parse(savedProfile));
      addMessage('enzo', '¡Bienvenido de vuelta! ¿Qué vamos a planear hoy? Elige una opción abajo. 👇');
    } else {
      startOnboarding();
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const addMessage = (sender: 'enzo' | 'user', text: string, ideas?: ContentIdea[], stories?: StorySequence) => {
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender,
      text,
      ideas,
      stories,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const startOnboarding = () => {
    addMessage('enzo', INITIAL_MSG);
    setTimeout(() => {
      addMessage('enzo', "¿Cuál es tu nicho? (Ejemplo: Fitness, Marketing, Repostería...)");
      setOnboardingStep(1);
    }, 1000);
  };

  const handleOnboardingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const val = inputValue.trim();
    addMessage('user', val);
    setInputValue('');

    if (onboardingStep === 1) {
      const partialProfile = { niche: val, targetAudience: '', sellingGoal: '' };
      localStorage.setItem('enzo_profile_draft', JSON.stringify(partialProfile));
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        addMessage('enzo', "Entendido. ¿A quién le hablas? Cuéntame quién es tu público objetivo (Edad, intereses, dolores...).");
        setOnboardingStep(2);
      }, 1000);
    } else if (onboardingStep === 2) {
      const draft = JSON.parse(localStorage.getItem('enzo_profile_draft') || '{}');
      const updatedDraft = { ...draft, targetAudience: val };
      localStorage.setItem('enzo_profile_draft', JSON.stringify(updatedDraft));
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        addMessage('enzo', "Brillante. Por último, ¿qué es lo que quieres vender o de qué temas principales quieres hablar?");
        setOnboardingStep(3);
      }, 1000);
    } else if (onboardingStep === 3) {
      const draft = JSON.parse(localStorage.getItem('enzo_profile_draft') || '{}');
      const finalProfile: UserProfile = { ...draft, sellingGoal: val };
      setProfile(finalProfile);
      localStorage.setItem('enzo_profile', JSON.stringify(finalProfile));
      localStorage.removeItem('enzo_profile_draft');
      setOnboardingStep(0);
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        addMessage('enzo', "¡Perfecto! Ya tengo todo mapeado. 🧠 Ahora, dime: ¿Qué tipo de contenido quieres crear hoy?");
      }, 1000);
    }
  };

  const handleContentTypeSelect = async (type: ContentType) => {
    if (!profile) return;
    addMessage('user', `Necesito: ${type.toUpperCase()}`);
    setIsTyping(true);

    try {
      if (type === ContentType.HISTORIAS_DIA) {
        const stories = await generateStorySequence(profile);
        setIsTyping(false);
        addMessage('enzo', `Aquí tienes tu secuencia de historias para hoy. El tema central es: ${stories.theme}`, undefined, stories);
      } else {
        const ideas = await generateContentIdeas(profile, type);
        setIsTyping(false);
        addMessage('enzo', `He diseñado estas estrategias de storytelling para ti:`, ideas);
      }
      addMessage('enzo', "¿Qué más podemos planear?");
    } catch (error) {
      setIsTyping(false);
      addMessage('enzo', "Hubo un error en la matriz creativa. ¿Reintentamos?");
    }
  };

  const resetProfile = () => {
    if (confirm("¿Borrar perfil y empezar de cero?")) {
      localStorage.removeItem('enzo_profile');
      setProfile(null);
      setMessages([]);
      setShowProfile(false);
      startOnboarding();
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-gray-100 shadow-2xl relative overflow-hidden">
      {/* Header */}
      <header className="whatsapp-gradient text-white p-4 flex items-center justify-between shadow-md z-20">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => profile && setShowProfile(!showProfile)}>
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden border-2 border-green-300">
            <img src="https://api.dicebear.com/7.x/bottts/svg?seed=Enzo" alt="Enzo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="font-bold text-lg flex items-center">
              Enzo AI 
              {profile && <span className="ml-2 text-[10px] bg-green-400 text-green-900 px-1.5 py-0.5 rounded-full animate-pulse">PRO</span>}
            </h1>
            <p className="text-xs text-green-200">Estratega Activo • {profile?.niche || 'Iniciando'}</p>
          </div>
        </div>
        <button onClick={() => profile && setShowProfile(!showProfile)} className="p-2 hover:bg-white/10 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </button>
      </header>

      {/* Profile Info Overlay */}
      {showProfile && profile && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 pt-20" onClick={() => setShowProfile(false)}>
          <div className="bg-white w-full rounded-3xl p-6 shadow-2xl space-y-6 animate-in slide-in-from-top duration-300" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-2xl">👤</div>
                <h2 className="text-xl font-black text-gray-800 tracking-tight">Datos del Estratega</h2>
              </div>
              <button onClick={() => setShowProfile(false)} className="bg-gray-100 p-2 rounded-full text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-5">
              <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100">
                <label className="text-[10px] font-black text-green-600 uppercase tracking-widest block mb-1">Tu Nicho</label>
                <p className="text-gray-800 font-bold text-lg">{profile.niche}</p>
              </div>
              <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest block mb-1">Tu Público</label>
                <p className="text-gray-800 font-bold">{profile.targetAudience}</p>
              </div>
              <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                <label className="text-[10px] font-black text-purple-600 uppercase tracking-widest block mb-1">Tu Objetivo / Oferta</label>
                <p className="text-gray-800 font-bold">{profile.sellingGoal}</p>
              </div>
            </div>
            <div className="pt-2 flex space-x-3">
              <button onClick={resetProfile} className="flex-1 bg-red-50 text-red-600 py-4 rounded-2xl font-black text-sm uppercase border border-red-200 hover:bg-red-100 transition-all">Borrar Datos</button>
              <button onClick={() => setShowProfile(false)} className="flex-1 bg-green-600 text-white py-4 rounded-2xl font-black text-sm uppercase shadow-xl shadow-green-200 hover:bg-green-700 transition-all">Seguir Creando</button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Area */}
      <main ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#e5ddd5] bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[92%] p-3 rounded-2xl shadow-sm relative ${msg.sender === 'user' ? 'bg-[#dcf8c6] text-gray-800 rounded-tr-none' : 'bg-white text-gray-800 rounded-tl-none border border-gray-200'}`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
              
              {msg.ideas && (
                <div className="mt-4 space-y-6">
                  {msg.ideas.map((idea, idx) => (
                    <div key={idx} className="bg-gray-50 border-l-4 border-green-600 rounded-r-2xl p-4 space-y-3 shadow-inner">
                      <div className="flex justify-between items-center"><h3 className="text-green-800 font-black text-base uppercase">{idea.title}</h3></div>
                      <div className="space-y-4 text-sm text-gray-700">
                        <div><p className="font-black text-gray-900 text-xs">🪝 GANCHO:</p><p className="italic bg-white p-2 rounded border border-gray-100 mt-1">"{idea.hook}"</p></div>
                        <div><p className="font-black text-gray-900 text-xs">📖 STORYTELLING:</p><p className="bg-white/50 p-2 rounded mt-1 leading-snug">{idea.storytellingAngle}</p></div>
                        <div><p className="font-black text-gray-900 text-xs">🎬 GUION DETALLADO:</p><p className="whitespace-pre-wrap bg-white p-3 rounded border border-gray-100 mt-1 text-[11px] leading-relaxed text-gray-800">{idea.detailedScript}</p></div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-blue-50 p-2 rounded border border-blue-100"><p className="font-black text-blue-800 text-[9px] uppercase">CTA</p><p className="text-[10px] font-bold">{idea.cta}</p></div>
                          <div className="bg-purple-50 p-2 rounded border border-purple-100"><p className="font-black text-purple-800 text-[9px] uppercase">VISUAL</p><p className="text-[10px]">{idea.visualSuggestion}</p></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {msg.stories && (
                <div className="mt-4 space-y-4">
                  <div className="bg-orange-50 border-t-4 border-orange-400 p-4 rounded-b-2xl">
                    <h3 className="text-orange-900 font-black text-sm uppercase mb-3">Secuencia de Historias</h3>
                    <div className="space-y-4">
                      {msg.stories.stories.map((s, idx) => (
                        <div key={idx} className="bg-white p-3 rounded-xl shadow-sm border border-orange-100">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="w-6 h-6 bg-orange-400 text-white rounded-full flex items-center justify-center text-[10px] font-bold">{s.number}</span>
                            <span className="text-[10px] font-black text-orange-600 uppercase tracking-tighter bg-orange-50 px-2 py-0.5 rounded">{s.objective}</span>
                          </div>
                          <p className="text-xs font-bold text-gray-800 mb-1">🎬 Visual: {s.visual}</p>
                          <p className="text-[11px] text-gray-600 leading-relaxed mb-2 bg-gray-50 p-2 rounded italic">"{s.script}"</p>
                          <div className="bg-orange-100/50 p-1.5 rounded flex items-center text-[9px] font-black text-orange-700 uppercase">
                            <span className="mr-1">💬</span> INTERACCIÓN: {s.interaction}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              
              <span className="text-[10px] text-gray-400 block text-right mt-1">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-200">
              <div className="flex space-x-1"><div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce"></div><div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div><div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div></div>
            </div>
          </div>
        )}
      </main>

      {/* Footer Controls */}
      <footer className="bg-white p-4 border-t border-gray-200 shadow-inner">
        {onboardingStep > 0 ? (
          <form onSubmit={handleOnboardingSubmit} className="flex space-x-2">
            <input 
              type="text" 
              value={inputValue} 
              onChange={(e) => setInputValue(e.target.value)} 
              placeholder="Tu respuesta estratégica..." 
              className="flex-1 p-4 rounded-2xl bg-gray-100 border-none focus:outline-none focus:ring-2 focus:ring-[#128c7e] text-sm font-medium text-gray-900" 
            />
            <button type="submit" className="bg-[#128c7e] text-white p-4 rounded-2xl hover:bg-[#075e54] transition-all shadow-lg active:scale-95"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg></button>
          </form>
        ) : profile ? (
          <div className="space-y-4">
             <div className="grid grid-cols-2 gap-3">
              <button onClick={() => handleContentTypeSelect(ContentType.HISTORIAS_DIA)} disabled={isTyping} className="col-span-2 p-4 bg-orange-500 text-white rounded-2xl font-black text-sm uppercase shadow-lg shadow-orange-100 hover:bg-orange-600 transition-all flex items-center justify-center space-x-2">
                <span>📸</span> <span>Historias del Día (Estrategia 24h)</span>
              </button>
              <button onClick={() => handleContentTypeSelect(ContentType.VIRAL)} disabled={isTyping} className="p-3 bg-white border-2 border-green-500/20 text-green-700 rounded-2xl font-black hover:bg-green-500 hover:text-white transition-all text-[10px] uppercase flex flex-col items-center shadow-sm">
                <span className="text-xl mb-1">🚀</span>Viral
              </button>
              <button onClick={() => handleContentTypeSelect(ContentType.CONFIANZA)} disabled={isTyping} className="p-3 bg-white border-2 border-blue-500/20 text-blue-700 rounded-2xl font-black hover:bg-blue-500 hover:text-white transition-all text-[10px] uppercase flex flex-col items-center shadow-sm">
                <span className="text-xl mb-1">🤝</span>Confianza
              </button>
              <button onClick={() => handleContentTypeSelect(ContentType.AUTORIDAD)} disabled={isTyping} className="p-3 bg-white border-2 border-purple-500/20 text-purple-700 rounded-2xl font-black hover:bg-purple-500 hover:text-white transition-all text-[10px] uppercase flex flex-col items-center shadow-sm">
                <span className="text-xl mb-1">👑</span>Autoridad
              </button>
              <button onClick={() => handleContentTypeSelect(ContentType.VENTA_SIN_VENTAR)} disabled={isTyping} className="p-3 bg-white border-2 border-pink-500/20 text-pink-700 rounded-2xl font-black hover:bg-pink-500 hover:text-white transition-all text-[10px] uppercase flex flex-col items-center shadow-sm">
                <span className="text-xl mb-1">💎</span>Transformación
              </button>
            </div>
          </div>
        ) : null}
      </footer>
    </div>
  );
};

export default App;
