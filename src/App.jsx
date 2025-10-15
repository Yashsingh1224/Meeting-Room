import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import InterviewRoom from './pages/InterviewRoom';

function App() {
  return (
    <Router>
      <div className="w-full h-screen bg-gray-100 text-gray-800">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/interview/:interviewId/:role" element={<InterviewRoom />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;