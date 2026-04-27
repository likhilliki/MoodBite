import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Home, PlusCircle, Activity, BookOpen, Settings as SettingsIcon } from 'lucide-react';

const Onboarding = () => (
  <div className="p-6 flex flex-col flex-1 justify-center items-center">
    <h1 className="text-3xl font-bold mb-4">MoodBite</h1>
    <p className="text-center text-gray-600 mb-8">Track your food, discover your mood patterns.</p>
    <button className="bg-primary-500 text-white w-full py-3 rounded-lg font-semibold shadow-md active:scale-95 transition-transform">
      Continue with Google
    </button>
  </div>
);

const LogMeal = () => (
  <div className="p-6">
    <h2 className="text-xl font-bold mb-6">Log Meal</h2>
    <div className="w-full h-48 bg-gray-200 rounded-xl mb-4 flex items-center justify-center border-2 border-dashed border-gray-300">
      <span className="text-gray-500 font-medium">Capture Photo</span>
    </div>
    <div className="mb-6">
      <label className="block text-sm font-medium text-gray-700 mb-2">How do you feel before eating?</label>
      <input type="range" min="1" max="5" className="w-full" />
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>Stressed</span>
        <span>Neutral</span>
        <span>Great</span>
      </div>
    </div>
    <button className="bg-primary-500 text-white w-full py-3 rounded-lg font-semibold shadow-md">
      Analyze Meal
    </button>
  </div>
);

const CheckIn = () => (
  <div className="p-6 flex flex-col justify-center flex-1">
    <h2 className="text-2xl font-bold mb-2">Post-Meal Check-in</h2>
    <p className="text-gray-500 mb-8">How are you feeling 2 hours after your meal?</p>
    
    {['Energy', 'Focus', 'Digestion'].map(metric => (
      <div key={metric} className="mb-6">
        <label className="block text-sm font-semibold text-gray-800 mb-2">{metric}</label>
        <div className="flex justify-between gap-2">
          {[1,2,3,4,5].map(n => (
            <button key={n} className="flex-1 py-2 bg-gray-100 hover:bg-primary-50 hover:text-primary-500 rounded font-medium border border-transparent hover:border-primary-200 transition-colors">
              {n}
            </button>
          ))}
        </div>
      </div>
    ))}
    
    <button className="bg-dark text-white w-full py-3 rounded-lg font-semibold mt-4">
      Save Check-in
    </button>
  </div>
);

const Dashboard = () => (
  <div className="p-6">
    <div className="flex justify-between items-center mb-6">
      <h2 className="text-2xl font-bold">Today</h2>
      <div className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
        🔥 4 Day Streak
      </div>
    </div>
    <div className="bg-gradient-to-r from-primary-500 to-teal-500 text-white p-5 rounded-2xl shadow-lg mb-6">
      <h3 className="font-semibold text-lg opacity-90">Current Archetype</h3>
      <p className="text-2xl font-bold mt-1">StressSnacker</p>
    </div>
    <h3 className="font-semibold mb-3">Recent Meals</h3>
    <div className="space-y-3">
      <div className="p-4 bg-gray-50 rounded-xl flex justify-between items-center border border-gray-100">
        <div>
          <p className="font-semibold">Avocado Toast</p>
          <p className="text-sm text-gray-500">420 kcal</p>
        </div>
        <span className="text-primary-500 font-medium text-sm">Waiting Check-in</span>
      </div>
    </div>
  </div>
);

const GutJournal = () => (
  <div className="p-6 bg-yellow-50 min-h-screen">
    <h2 className="text-2xl font-bold mb-6 text-yellow-900">Weekly Insight</h2>
    <div className="bg-white p-5 rounded-2xl shadow-sm mb-6 border border-yellow-100">
      <p className="text-gray-700 leading-relaxed">
        You tend to crave sugary foods around 3 PM on workdays, which usually leads to a crash by 5 PM. Try keeping a high-protein snack nearby.
      </p>
    </div>
    <h3 className="font-semibold text-yellow-800 mb-3">Habit Experiment</h3>
    <div className="bg-white p-4 rounded-xl border-l-4 border-primary-500 shadow-sm">
      <p className="font-medium text-gray-800">Drink a glass of water before grabbing a snack today.</p>
    </div>
  </div>
);

const Settings = () => (
  <div className="p-6">
    <h2 className="text-2xl font-bold mb-6">Settings</h2>
    <div className="space-y-4">
      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
        <span className="font-medium">Push Notifications</span>
        <input type="checkbox" defaultChecked className="toggle" />
      </div>
      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
        <span className="font-medium">Dietary Preferences</span>
        <span className="text-gray-500 text-sm">Vegan</span>
      </div>
      <button className="w-full text-left p-3 text-red-500 font-medium hover:bg-red-50 rounded-lg mt-4 transition-colors">
        Export Data (GDPR)
      </button>
      <button className="w-full text-left p-3 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors">
        Log Out
      </button>
    </div>
  </div>
);

const Layout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col h-[850px] w-full bg-white relative">
    <div className="flex-1 overflow-y-auto pb-20">
      {children}
    </div>
    <nav className="absolute bottom-0 w-full bg-white border-t border-gray-100 flex justify-around p-3 pb-5 supports-[padding:max(0px)]:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Link to="/dashboard" className="flex flex-col items-center text-gray-400 hover:text-primary-500">
        <Home size={24} />
        <span className="text-[10px] mt-1 font-medium">Home</span>
      </Link>
      <Link to="/journal" className="flex flex-col items-center text-gray-400 hover:text-primary-500">
        <BookOpen size={24} />
        <span className="text-[10px] mt-1 font-medium">Journal</span>
      </Link>
      <Link to="/log" className="flex flex-col items-center">
        <div className="bg-primary-500 text-white p-3 rounded-full -mt-6 shadow-lg shadow-primary-200">
          <PlusCircle size={24} />
        </div>
      </Link>
      <Link to="/checkin" className="flex flex-col items-center text-gray-400 hover:text-primary-500">
        <Activity size={24} />
        <span className="text-[10px] mt-1 font-medium">Check-in</span>
      </Link>
      <Link to="/settings" className="flex flex-col items-center text-gray-400 hover:text-primary-500">
        <SettingsIcon size={24} />
        <span className="text-[10px] mt-1 font-medium">Settings</span>
      </Link>
    </nav>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        {/* Device frame simulation for desktop view */}
        <div className="w-full max-w-md bg-white rounded-[3rem] shadow-2xl overflow-hidden border-8 border-gray-900 relative">
          <Routes>
            <Route path="/" element={<Onboarding />} />
            <Route path="/*" element={
              <Layout>
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/log" element={<LogMeal />} />
                  <Route path="/checkin" element={<CheckIn />} />
                  <Route path="/journal" element={<GutJournal />} />
                  <Route path="/settings" element={<Settings />} />
                </Routes>
              </Layout>
            } />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
