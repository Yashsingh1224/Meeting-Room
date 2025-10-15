import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
    const [interviewId, setInterviewId] = useState('');
    const [role, setRole] = useState('candidate');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const navigate = useNavigate();

    const handleJoinRoom = (e) => {
        e.preventDefault();
        if (!interviewId.trim() || !name.trim() || !email.trim()) {
            alert('Please fill out all fields.');
            return;
        }
        // Encode URI to be safe for special characters in name/email
        const encodedName = encodeURIComponent(name.trim());
        const encodedEmail = encodeURIComponent(email.trim());
        navigate(`/interview/${interviewId.trim()}/${role}?name=${encodedName}&email=${encodedEmail}`);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-pink-100">
            <div className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md">
                <h1 className="text-3xl font-bold text-center text-amber-700 mb-8 font-['Yatra_One']">
                    AI Interview Room
                </h1>
                <form onSubmit={handleJoinRoom} className="space-y-6">
                    <div>
                        <label htmlFor="interviewId" className="block text-sm font-medium text-gray-700">
                            Interview ID
                        </label>
                        <input
                            type="text"
                            id="interviewId"
                            value={interviewId}
                            onChange={(e) => setInterviewId(e.target.value)}
                            placeholder="Enter room name or ID"
                            className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                            Name
                        </label>
                        <input
                            type="text"
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your Name"
                            className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Your Email"
                            className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Select Your Role
                        </label>
                        <div className="flex justify-around bg-gray-100 p-2 rounded-lg">
                            <label className={`flex-1 text-center px-4 py-2 rounded-lg cursor-pointer transition ${role === 'candidate' ? 'bg-amber-600 text-white shadow' : 'text-gray-600'}`}>
                                <input
                                    type="radio"
                                    name="role"
                                    value="candidate"
                                    checked={role === 'candidate'}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="sr-only"
                                />
                                Candidate
                            </label>
                            <label className={`flex-1 text-center px-4 py-2 rounded-lg cursor-pointer transition ${role === 'hr' ? 'bg-pink-600 text-white shadow' : 'text-gray-600'}`}>
                                <input
                                    type="radio"
                                    name="role"
                                    value="hr"
                                    checked={role === 'hr'}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="sr-only"
                                />
                                HR
                            </label>
                            <label className={`flex-1 text-center px-4 py-2 rounded-lg cursor-pointer transition ${role === 'observer' ? 'bg-gray-600 text-white shadow' : 'text-gray-600'}`}>
                                <input
                                    type="radio"
                                    name="role"
                                    value="observer"
                                    checked={role === 'observer'}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="sr-only"
                                />
                                Observer
                            </label>
                        </div>
                    </div>
                    <button
                        type="submit"
                        className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg shadow-md transition transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500"
                    >
                        Join Room
                    </button>
                </form>
            </div>
        </div>
    );
}
